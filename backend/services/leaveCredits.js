const { define, ref, number, person, same, text, requireValue, today } = require("./workspace")
const { LEAVE_LIMITS } = require("../utils/leavePolicy")
const { getIndiaDate } = require("../utils/attendanceTime")
const { LeavePolicy } = require("../models/Policies")
const User = require("../models/User")
const Rule = define(
  "LeaveCreditRule",
  { year: Number, type: String, monthly: Number, carryCap: Number, cashCap: Number, actor: ref },
  (schema) => schema.index({ year: 1, type: 1 }, { unique: true }),
)
const Entry = define(
  "LeaveCreditEntry",
  {
    employee: ref,
    employeeId: String,
    year: Number,
    type: String,
    action: String,
    days: Number,
    reference: { type: String, unique: true },
    actor: ref,
  },
  (schema) => schema.index({ employee: 1, year: 1 }),
)
function days(value) {
  const v = Number(value)
  requireValue(
    (typeof value === "string" || typeof value === "number") &&
      /^\d+(\.5)?$/.test(String(value)) &&
      v >= 0 &&
      v <= 366,
    "Enter days in half-day increments",
  )
  return v
}
function entitlement(year, limit, rule, entries, joiningDate, asOf = today()) {
  let earned = limit
  if (rule?.monthly) {
    // Credit at the end of each complete calendar month, capped by the annual limit.
    const joined = joiningDate ? getIndiaDate(joiningDate) : null
    const completed =
      Number(asOf.slice(0, 4)) === year ? Number(asOf.slice(5, 7)) - 1 : asOf.slice(0, 4) > year ? 12 : 0
    const skip =
      !joined || +joined.slice(0, 4) > year
        ? 12
        : +joined.slice(0, 4) < year
          ? 0
          : Number(joined.slice(5, 7)) - (joined.endsWith("-01") ? 1 : 0)
    earned = Math.min(limit, Math.max(0, completed - skip) * rule.monthly)
  }
  const sum = (action) => entries.filter((e) => e.action === action).reduce((n, e) => n + e.days, 0)
  const carried = sum("Carry"),
    encashed = sum("Encash")
  return { earned, carried, encashed, total: earned + carried - encashed }
}
async function policy(year, session) {
  const stored = await LeavePolicy.findOne({ year })
    .session(session || null)
    .lean()
  const rules = await Rule.find({ year })
    .session(session || null)
    .lean()
  return { limits: stored?.limits || LEAVE_LIMITS, rules }
}
async function credits(employee, year, session) {
  const { limits, rules } = await policy(year, session)
  const entries = await Entry.find({ employee, year })
    .session(session || null)
    .lean()
  const user = rules.some((r) => r.monthly)
    ? await User.findById(employee)
        .select("joiningDate")
        .session(session || null)
        .lean()
    : null
  return Object.entries(limits).map(([type, limit]) => ({
    type,
    ...entitlement(
      year,
      limit,
      rules.find((r) => r.type === type),
      entries.filter((e) => e.type === type),
      user?.joiningDate,
    ),
  }))
}
async function configure(req, res) {
  const year = number(req.body.year, 2000, 2100)
  const type = text(req.body.type, 60)
  requireValue(Object.hasOwn((await policy(year)).limits, type), "Select an existing leave type")
  const { monthly, carryCap, cashCap } = req.body
  await Rule.updateOne(
    { year, type },
    { monthly: days(monthly), carryCap: days(carryCap), cashCap: days(cashCap), actor: req.user._id },
    { upsert: true },
  )
  res.sendStatus(204)
}
async function adjust(req, res) {
  const { action, type } = req.body
  requireValue(["Carry", "Encash"].includes(action) && typeof type === "string")
  const year = number(req.body.year, 2001, 2100)
  requireValue(year === Number(today().slice(0, 4)), "Only the current calendar year can be adjusted")
  const amount = days(req.body.days)
  requireValue(amount > 0)
  const target = await person(req.body.employeeId)
  requireValue(!same(target._id, req.user._id), "Independent HR review required", 403)
  const reference = text(req.body.reference, 80).toUpperCase()
  await require("mongoose").connection.transaction(async (session) => {
    const lock = await User.updateOne(
      { _id: target._id, isActive: true },
      { $inc: { __v: 1 } },
      { session },
    )
    requireValue(lock.matchedCount, "Employee unavailable", 409)
    const rule = await Rule.findOne({ year, type }).session(session)
    requireValue(rule, "Configure this leave type first")
    const get = require("../controllers/leaveController").getBalanceData
    const balance = (await get(target._id, year, session)).find((b) => b.type === type)
    requireValue(balance, "Unknown leave type")
    if (action === "Carry") {
      const previous = (await get(target._id, year - 1, session)).find((b) => b.type === type)
      const joined = await User.findById(target._id).select("joiningDate").session(session)
      requireValue(
        joined.joiningDate &&
          Number(getIndiaDate(joined.joiningDate).slice(0, 4)) < year &&
          previous &&
          balance.carried + amount <= Math.min(rule.carryCap, previous.available),
        "Carry exceeds last year’s unused balance or configured cap",
        409,
      )
    } else
      requireValue(
        balance.encashed + amount <= rule.cashCap && amount <= balance.available,
        "Encashment exceeds balance or configured cap",
        409,
      )
    await Entry.create(
      [
        {
          employee: target._id,
          employeeId: target.employeeId,
          year,
          type,
          action,
          days: amount,
          reference,
          actor: req.user._id,
        },
      ],
      { session },
    )
  })
  res.sendStatus(201)
}
module.exports = { entitlement, days, credits, policy, configure, adjust, Rule, Entry }
