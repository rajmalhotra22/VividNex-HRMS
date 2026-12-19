const { router, hr, define, ref, requireValue } = require("../services/workspace")
const { notify } = require("../services/notifications")
const api = router()
api.use(hr)
const Workflow = define("Workflow", {
  key: { type: String, unique: true },
  summary: String,
  category: String,
  recipient: ref,
  message: String,
  status: { type: String, default: "Pending" },
  history: [{ action: String, actor: ref, at: { type: Date, default: Date.now } }],
})
function hasReminder(row) {
  return require("../models/Notification").Notice.exists({
    recipient: row.recipient,
    event: row.category + "/workflow/" + row.key,
  })
}
function conflict(a, b) {
  return (
    a.startsAt < b.endsAt &&
    a.endsAt > b.startsAt &&
    a.interviewers.some((i) => b.interviewers.map(String).includes(String(i)))
  )
}
function alternative(interview, all) {
  const duration = interview.endsAt - interview.startsAt
  if (!(duration > 0)) return null
  for (let i = 1; i <= 7; i++) {
    const startsAt = new Date(+interview.startsAt + i * 86400000)
    const endsAt = new Date(+startsAt + duration)
    if (!all.some((b) => conflict({ ...interview, startsAt, endsAt }, b))) return startsAt
  }
  return null
}
async function suggestions() {
  const results = []
  const now = new Date()
  const next = new Date(+now + 30 * 86400000)
  function add(row, category, summary, message) {
    results.push({
      key: category + "/" + row._id + "/" + Number(row.updatedAt),
      summary,
      category,
      recipient: message ? row.employee : null,
      message,
    })
  }
  for (const p of await require("../models/Payroll")
    .find({ status: "Pending", approvedAt: null })
    .lean()) {
    if (p.netSalary === 0 || Math.abs(p.grossSalary - p.totalDeductions - p.netSalary) > 0.005)
      add(p, "Payroll", p.employeeId + " · " + p.month + " · Check zero net or inconsistent totals")
  }
  for (const d of await require("../models/ManagedDocument")
    .find({ archivedAt: null, employee: { $ne: null }, expiryDate: { $gt: now, $lte: next } })
    .lean())
    add(
      d,
      "Document",
      "Document expires " + d.expiryDate.toISOString().slice(0, 10),
      "Please review your expiring document.",
    )
  for (const t of await require("../models/Ticket")
    .Ticket.find({ due: { $lt: now }, resolved: null })
    .lean())
    add(
      t,
      "Helpdesk",
      t.code +
        " · " +
        t.category +
        " · Escalation review overdue. Draft reply for agent review: We are following up on this request.",
    )
  for (const c of await require("../models/OnboardingChecklist")
    .find({ "tasks.status": "Blocked" })
    .lean())
    add(
      c,
      "Onboarding",
      "Review blocked checklist items and outstanding training.",
      "Please review your onboarding checklist.",
    )
  const courses = await require("../models/Onboarding").aggregate([
    { $match: { active: true, status: { $nin: ["Draft", "Cancelled", "Completed"] } } },
    { $unwind: "$templateSnapshot.trainingCourses" },
    { $match: { "templateSnapshot.trainingCourses.mandatory": true } },
    { $project: { employee: 1, course: "$templateSnapshot.trainingCourses.course", updatedAt: 1 } },
    {
      $lookup: {
        from: require("../models/LearningEnrollment").collection.name,
        localField: "employee",
        foreignField: "employee",
        let: { courseId: "$course" },
        pipeline: [
          { $match: { $expr: { $eq: ["$course", "$$courseId"] } } },
          { $project: { status: 1, progressPercentage: 1, updatedAt: 1 } },
        ],
        as: "enrollment",
      },
    },
    {
      $lookup: {
        from: require("../models/LearningCourse").collection.name,
        localField: "course",
        foreignField: "_id",
        pipeline: [{ $match: { status: "Published" } }, { $project: { title: 1 } }],
        as: "details",
      },
    },
    { $unwind: "$details" },
  ])
  for (const row of courses) {
    const enrollment = row.enrollment[0]
    if (enrollment?.status === "Completed") continue
    const missing = !enrollment || ["Withdrawn", "Awaiting Approval"].includes(enrollment.status)
    add(
      {
        ...row,
        _id: String(row._id) + "/" + row.course,
        updatedAt: enrollment?.updatedAt || row.updatedAt,
      },
      "Training",
      (missing ? "Review enrollment for " : "Continue mandatory course · ") +
        row.details.title +
        (missing ? "" : " · " + enrollment.progressPercentage + "% completed"),
      missing ? undefined : "Please review your assigned onboarding course in Learning.",
    )
  }
  for (const l of await require("../models/Leave")
    .find({ status: { $in: ["Pending", "Manager Approved"] } })
    .lean()) {
    const overlap = await require("../models/Attendance").exists({
      employee: l.employee,
      date: { $in: l.workingDates },
    })
    const balance = (
      await require("../controllers/leaveController").getBalanceData(l.employee, l.year)
    ).find((b) => b.type === l.leaveType)
    add(
      l,
      "Leave",
      l.leaveType +
        " · " +
        l.startDate +
        " · " +
        l.totalDays +
        " days · " +
        (balance ? balance.available + " days available after pending requests · " : "") +
        (overlap ? "Check attendance conflict" : "No attendance conflict found"),
    )
  }
  const interviews = await require("../models/RecruitmentInterview")
    .find({
      status: "Scheduled",
      endsAt: { $gt: now },
      startsAt: { $lt: new Date(+next + 9 * 86400000) },
    })
    .lean()
  for (const a of interviews) {
    if (a.startsAt < now || a.startsAt > next) continue
    const other = interviews.find((b) => b !== a && conflict(a, b))
    const option = other && alternative(a, interviews)
    add(
      a,
      "Interview",
      other
        ? "Check scheduling conflict at " +
            a.startsAt.toISOString() +
            (option
              ? " · Possible alternative " +
                option.toISOString() +
                " · Check holidays and participant availability before scheduling."
              : " · No alternative at this time in the following week.")
        : "Invitation draft · Please confirm availability at " + a.startsAt.toISOString(),
    )
  }
  return results
}
const lease = 10 * 60000
api.get("/", async (req, res) => {
  const page = Math.max(1, Math.min(100000, parseInt(req.query.page) || 1))
  const states = ["Pending", "Processing", "Failed", "Processed", "Reviewed", "Skipped", "Cancelled"]
  if (req.query.status) requireValue(states.includes(req.query.status))
  const records = await Workflow.find(req.query.status ? { status: req.query.status } : {})
    .sort({ updatedAt: -1, _id: -1 })
    .skip((page - 1) * 40)
    .limit(41)
    .lean()
  res.json({
    states,
    more: records.length > 40,
    items: records.slice(0, 40).map((row) => ({
      ...row,
      recoverable: row.status === "Processing" && Date.now() - row.updatedAt > lease,
    })),
  })
})
api.post("/", async (req, res) => {
  const rows = await suggestions()
  // Preserve prior reviewer decisions and refresh only stale, undecided items.
  for (let offset = 0; offset < rows.length; offset += 200) {
    const batch = rows.slice(offset, offset + 200)
    const existing = await Workflow.find({ key: { $in: batch.map((row) => row.key) } })
      .select("key status summary __v")
      .lean()
    const byKey = new Map(existing.map((item) => [item.key, item]))
    const writes = []
    for (const row of batch) {
      const previous = byKey.get(row.key)
      if (!previous) {
        writes.push({
          updateOne: {
            filter: { key: row.key },
            update: {
              $setOnInsert: {
                ...row,
                status: "Pending",
                createdAt: new Date(),
                updatedAt: new Date(),
                __v: 0,
                history: [{ action: "Proposed", actor: req.user._id, at: new Date() }],
              },
            },
            upsert: true,
            timestamps: false,
          },
        })
      } else if (["Pending", "Failed"].includes(previous.status) && previous.summary !== row.summary) {
        writes.push({
          updateOne: {
            filter: { _id: previous._id, status: previous.status, __v: previous.__v },
            update: {
              $set: { summary: row.summary },
              $inc: { __v: 1 },
              $push: { history: { action: "Refreshed", actor: req.user._id, at: new Date() } },
            },
          },
        })
      }
    }
    if (writes.length) await Workflow.bulkWrite(writes)
  }
  res.sendStatus(204)
})
api.post("/:id", async (req, res) => {
  const row = await Workflow.findById(req.params.id)
  if (req.body.action === "Recover") {
    requireValue(
      row?.status === "Processing" && Date.now() - row.updatedAt > lease,
      "Processing is still active or already complete",
      409,
    )
    const exists = await hasReminder(row)
    row.status = exists ? "Processed" : "Failed"
    row.history.push({ action: "Recovered · " + row.status, actor: req.user._id })
    await row.save()
    return res.sendStatus(204)
  }
  requireValue(row && ["Pending", "Failed"].includes(row.status), "Already reviewed", 409)
  if (req.body.action === "Cancel") row.status = "Cancelled"
  else {
    requireValue(req.body.action === "Confirm")
    const fresh = (await suggestions()).find((s) => s.key === row.key)
    requireValue(
      fresh &&
        fresh.summary === row.summary &&
        fresh.message === row.message &&
        String(fresh.recipient || "") === String(row.recipient || ""),
      "Suggestion is stale. Cancel and scan again.",
      409,
    )
    if (row.message) {
      row.status = "Processing"
      row.history.push({ action: "Confirmed", actor: req.user._id })
      await row.save()
      try {
        await notify(fresh.recipient, fresh.category, "workflow/" + fresh.key, fresh.message)
        row.status = (await hasReminder(row)) ? "Processed" : "Skipped"
      } catch {
        row.status = "Failed"
      }
    } else row.status = "Reviewed"
  }
  row.history.push({ action: row.status, actor: req.user._id })
  await row.save()
  res.sendStatus(204)
})
module.exports = api
module.exports.conflict = conflict

module.exports.alternative = alternative
