const { Holiday, Week, parse, calendar, kinds, eligibility } = require("../models/Holiday")
const { router, hr, staff, requireValue, number, day } = require("../services/workspace")
const { getIndiaDate } = require("../utils/attendanceTime")
const { Post } = require("../models/Engagement")
const { Roster } = require("../models/Roster")
const api = router()
api.get("/", async (req, res) => {
  const start = day(req.query.start)
  const end = day(req.query.end)
  requireValue(end >= start && Date.parse(end) - Date.parse(start) <= 366 * 86400000)
  const dates = { $gte: start, $lte: end }
  const times = {
    $gte: new Date(start + "T00:00:00+05:30"),
    $lt: new Date(Date.parse(end + "T00:00:00+05:30") + 86400000),
  }
  const employee = req.user._id
  const items = await Holiday.find({
    date: dates,
    archived: false,
    ...(staff(req.user)
      ? {}
      : { department: { $in: ["", req.user.department] }, ...eligibility(req.user.employeeId) }),
  })
    .select(staff(req.user) ? "" : "-eligibleIds")
    .lean()
  if (staff(req.user)) {
    const datesToCheck = items.filter(
      (item) =>
        item.kind === "Company" ||
        item.kind === "Department" ||
        (item.kind === "Regional" && item.region && item.department),
    )
    if (datesToCheck.length) {
      const shifts = await Roster.aggregate([
        { $match: { date: { $in: datesToCheck.map((h) => h.date) } } },
        {
          $group: {
            _id: { date: "$date", department: "$department", employeeId: "$employeeId" },
            count: { $sum: 1 },
          },
        },
      ])
      for (const item of datesToCheck)
        item.conflicts = shifts
          .filter(
            (row) =>
              row._id.date === item.date &&
              (!item.department || row._id.department === item.department) &&
              (!item.eligibleIds?.length || item.eligibleIds.includes(row._id.employeeId)),
          )
          .reduce((sum, row) => sum + row.count, 0)
    }
  }
  const events = await require("../services/milestones").milestones(start, end)
  for (const [name, field, filter, label] of [
    ["RecruitmentInterview", "startsAt", { interviewers: employee, status: "Scheduled" }, "Interview"],
    [
      "LearningSession",
      "startAt",
      { participants: { $elemMatch: { employee, status: { $ne: "Cancelled" } } }, status: "Scheduled" },
      "Training",
    ],
    [
      "OnboardingMeeting",
      "startsAt",
      { $or: [{ employee }, { manager: employee }], status: "Scheduled" },
      "Onboarding meeting",
    ],
    [
      "PerformanceCheckIn",
      "scheduledAt",
      { $or: [{ employee }, { manager: employee }], status: "Scheduled" },
      "One on one",
    ],
    [
      "Task",
      "dueDate",
      { assignedTo: employee, isDeleted: false, status: { $ne: "Completed" } },
      "Task due",
    ],
  ]) {
    for (const row of await require("../models/" + name)
      .find({ ...filter, [field]: times })
      .select(field)
      .lean())
      events.push({ date: getIndiaDate(row[field]), title: label })
  }
  for (const row of await require("../models/Leave")
    .find({ employee, status: "Approved", workingDates: { $elemMatch: dates } })
    .select("workingDates portion"))
    for (const d of row.workingDates)
      if (d >= start && d <= end)
        events.push({
          date: d,
          title: row.portion && row.portion !== "Full" ? row.portion + " leave" : "Approved leave",
        })
  for (const row of await Roster.find({ employee, date: dates }).select("date shift"))
    events.push({ date: row.date, title: row.shift })
  for (const row of await Post.find({ kind: "Event", approved: true, date: dates }))
    events.push({ date: row.date, title: row.body })
  res.json({
    kinds,
    items,
    events,
    ...(await calendar(req.user.department, start, end, req.user.employeeId)),
  })
})
api.post("/", hr, async (req, res) => {
  const rows = Array.isArray(req.body) ? req.body : [req.body]
  requireValue(rows.length > 0 && rows.length <= 250)
  const parsed = rows.map(parse)
  const ids = [...new Set(parsed.flatMap((r) => r.eligibleIds))]
  if (ids.length) {
    const people = await require("../models/User")
      .find({
        employeeId: { $in: ids },
        isActive: true,
        isDeleted: { $ne: true },
        accountActivated: true,
      })
      .select("employeeId department")
      .lean()
    const teams = new Map(people.map((p) => [p.employeeId, p.department]))
    requireValue(
      parsed.every((r) => r.eligibleIds.every((id) => teams.get(id) === r.department)),
      "Check eligible employee IDs and department",
    )
  }
  const names = [...new Set(parsed.map((r) => r.department).filter(Boolean))]
  if (names.length)
    requireValue(
      (await require("../models/Department").countDocuments({ name: { $in: names } })) === names.length,
      "Choose existing departments",
    )
  await Holiday.bulkWrite(
    parsed.map((row) => ({
      updateOne: {
        filter: { title: row.title, date: row.date, department: row.department, archived: false },
        update: { $set: row },
        upsert: true,
      },
    })),
  )
  res.sendStatus(201)
})
api.post("/week", hr, async (req, res) => {
  const off = [
    ...new Set(
      String(req.body.off)
        .split(",")
        .map((v) => number(v, 0, 6)),
    ),
  ]
  requireValue(off.length < 7)
  await Week.updateOne({ key: "company" }, { off }, { upsert: true })
  res.sendStatus(204)
})
api.post("/:id/archive", hr, async (req, res) => {
  await Holiday.updateOne({ _id: req.params.id }, { archived: true })
  res.sendStatus(204)
})
module.exports = api
