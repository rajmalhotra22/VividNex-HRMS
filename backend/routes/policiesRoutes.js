const { router, hr, text, number, requireValue } = require("../services/workspace")
const { LeavePolicy, SalaryTemplate } = require("../models/Policies")
const Payroll = require("../models/Payroll")
const { LEAVE_LIMITS } = require("../utils/leavePolicy")
const salary = require("../utils/salaryCalculator")
const api = router()
api.use(hr)
api.get("/journal",require("../services/payrollJournal").exportJournal)
const statutory = require("../services/statutoryReview")
api.post("/deductions", statutory.configure)
api.get("/deductions", statutory.review)
const credits = require("../services/leaveCredits")
api.post("/rules", credits.configure)
api.post("/credits", credits.adjust)
api.post("/type", async (req, res) => {
  const year = number(req.body.year, 2000, 2100)
  const type = text(req.body.type, 60)
  requireValue(
    /^[A-Za-z][A-Za-z0-9 -]{1,59}$/.test(type) && !(type in Object.prototype),
    "Use a simple leave name",
  )
  const limit = credits.days(req.body.limit)
  await require("mongoose").connection.transaction(async (session) => {
    const record = await LeavePolicy.findOne({ year }).session(session)
    const limits = { ...(record?.limits || LEAVE_LIMITS) }
    requireValue(
      !Object.keys(limits).some((name) => name.toLowerCase() === type.toLowerCase()),
      "Type already exists",
      409,
    )
    limits[type] = limit
    await LeavePolicy.updateOne({ year }, { limits, updatedBy: req.user._id }, { session, upsert: true })
  })
  res.sendStatus(201)
})
api.post("/batch", require("../services/payrollBatch").prepare)
api.get("/", async (req, res) =>
  res.json({
    templates: await SalaryTemplate.find().limit(100),
    types: Object.keys(LEAVE_LIMITS),
    rules: await credits.Rule.find().sort({ year: -1 }),
    entries: await credits.Entry.find().sort({ createdAt: -1 }).limit(100),
    policies: await LeavePolicy.find().sort({ year: -1 }),
  }),
)
api.post("/leave", async (req, res) => {
  const year = number(req.body.year, 2000, 2100)
  const limits = Object.fromEntries(
    Object.keys(LEAVE_LIMITS).map((key) => [key, number(req.body[key], 0, 366)]),
  )
  const changes = Object.fromEntries(
    Object.entries(limits).map(([type, amount]) => ["limits." + type, amount]),
  )
  await LeavePolicy.updateOne(
    { year },
    { $set: { ...changes, updatedBy: req.user._id } },
    { upsert: true },
  )
  res.sendStatus(204)
})
api.post("/templates", async (req, res) => {
  let amounts
  try {
    amounts = salary(req.body)
  } catch {
    requireValue(false, "Check salary values")
  }
  await SalaryTemplate.create({ name: text(req.body.name, 80), amounts, createdBy: req.user._id })
  res.sendStatus(201)
})
api.post("/:id/approve", async (req, res) => {
  const result = await Payroll.updateOne(
    {
      _id: req.params.id,
      status: "Pending",
      approvedAt: null,
      generatedBy: { $ne: req.user._id },
      lastEditor: { $ne: req.user._id },
      employee: { $ne: req.user._id },
      updatedAt: new Date(req.body.version),
    },
    {
      $set: { approvedAt: new Date(), approvedBy: req.user._id },
      $push: { auditLog: { action: "Reviewed and locked", performedBy: req.user._id } },
    },
  )
  requireValue(result.modifiedCount, "Refresh and use an independent reviewer", 409)
  res.sendStatus(204)
})
module.exports = api
