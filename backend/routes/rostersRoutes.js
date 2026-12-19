const { Shift, Roster, interval } = require("../models/Roster")
const {
  router,
  staff,
  person,
  number,
  text,
  day,
  same,
  requireValue,
  hr,
} = require("../services/workspace")
const { publish } = require("../services/notifications")
const api = router()
const { bulk, swap, maySchedule, shiftDays, checkLeave } = require("../services/scheduling")
const User = require("../models/User")
async function scope(user) {
  if (staff(user)) return {}
  if (user.role === "Manager" && user.department && user.department !== "Unassigned")
    return {
      department: user.department,
      employee: {
        $in: await User.distinct("_id", { department: user.department, isDeleted: { $ne: true } }),
      },
    }
  return { employee: user._id }
}
api.get("/", async (req, res) => {
  const date = day(req.query.from)
  const until = new Date(Date.parse(date) + 31 * 86400000).toISOString().slice(0, 10)
  res.json({
    shifts: await Shift.find(),
    items: await Roster.find({ ...(await scope(req.user)), date: { $gte: date, $lt: until } })
      .select("-slots")
      .sort({ date: 1 }),
  })
})
api.post("/templates", hr, async (req, res) => {
  const { start, end } = req.body
  const shift = new Shift({
    name: text(req.body.name, 60),
    kind: text(req.body.kind, 30),
    start,
    end,
    grace: number(req.body.grace, 0, 240),
    breakMinutes: number(req.body.breakMinutes, 0, 720),
    overtime: number(req.body.overtime, 0, 720),
  })
  interval("2026-01-01", shift)
  await shift.save()
  res.sendStatus(201)
})
async function apply(row, shift, date, user) {
  const template = await Shift.findOne({ name: text(shift, 60) })
  requireValue(template, "Select an existing template")
  const times = interval(date, template)
  const originalDate = row.date
  await require("mongoose").connection.transaction(async (session) => {
    const locked = await User.updateOne(
      { _id: row.employee, department: row.department, isActive: true, isDeleted: { $ne: true } },
      { $inc: { __v: 1 } },
      { session },
    )
    requireValue(locked.matchedCount, "Check current team membership", 409)
    await checkLeave(row.employee, shiftDays(date, times.ends), session)
    requireValue(
      !(await require("../models/Attendance")
        .exists({
          employee: row.employee,
          date: { $in: [originalDate, date].filter(Boolean) },
        })
        .session(session)),
      "Attendance or leave already recorded",
      409,
    )
    Object.assign(row, times, { date, request: "" })
    row.history.push({ action: shift + " · " + date, author: user.name })
    await row.save({ session })
  })
  await publish(row.employee, "Shift", row._id + "/" + row.__v, "Roster updated for " + date)
}
api.post("/", async (req, res) => {
  requireValue(staff(req.user) || req.user.role === "Manager", "Access denied", 403)
  const employee = await person(req.body.employeeId)
  requireValue(
    staff(req.user) || (maySchedule(req.user, employee.department) && !same(employee._id, req.user._id)),
    "Outside your team",
    403,
  )
  const row = new Roster({
    employee: employee._id,
    employeeId: employee.employeeId,
    department: employee.department,
  })
  await apply(row, req.body.shift, day(req.body.date), req.user)
  res.sendStatus(201)
})
api.post("/rotation", async (req, res) => res.status(201).json(await bulk(req.user, req.body)))
api.post("/:id/swap", async (req, res) => {
  await swap(req.user, req.params.id, req.body)
  res.sendStatus(204)
})
api.post("/:id", async (req, res) => {
  const row = await Roster.findOne({ ...(await scope(req.user)), _id: req.params.id })
  requireValue(row, "Shift unavailable", 404)
  requireValue(!row.swap?.peer, "Resolve the swap before editing this assignment", 409)
  const own = same(row.employee, req.user._id)
  if (own) {
    row.request = text(req.body.shift, 60)
    requireValue(
      row.request !== row.shift && (await Shift.exists({ name: row.request })),
      "Choose a different existing template",
    )
    row.history.push({ action: "Requested " + row.request, author: req.user.name })
    await row.save()
  } else {
    requireValue(staff(req.user) || req.user.role === "Manager", "Access denied", 403)
    requireValue(
      req.body.date || (row.request && ["Approve", "Decline"].includes(req.body.decision)),
      "No change pending",
      409,
    )
    if (req.body.decision === "Decline") {
      row.history.push({ action: "Declined", author: req.user.name })
      row.request = ""
      await row.save()
    } else
      await apply(row, req.body.date ? row.shift : row.request, day(req.body.date || row.date), req.user)
  }
  res.sendStatus(204)
})
module.exports = api
