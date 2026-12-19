const { EventEmitter } = require("node:events")
const { Notice, Preferences, categories, Checkpoint } = require("../models/Notification")
const User = require("../models/User")
const mail = require("./mailPreview")
const changes = new EventEmitter()
const active = { isActive: true, accountActivated: true, isDeleted: { $ne: true } }

async function notify(recipient, category, key, message) {
  if (!recipient || !categories.includes(category)) return
  const [exists, prefs] = await Promise.all([
    User.exists({ _id: recipient, ...active }),
    Preferences.findOne({ recipient }).lean(),
  ])
  if (!exists || prefs?.muted.includes(category)) return
  const event = category + "/" + key
  try {
    // A unique index arbitrates simultaneous workers. Existing notices keep their read state.
    const result = await Notice.updateOne(
      { recipient, event },
      {
        $setOnInsert: { recipient, event, category, message, createdAt: new Date() },
      },
      { upsert: true, timestamps: false, runValidators: true },
    )
    if (!result.upsertedCount) return
    changes.emit(String(recipient))
    if (prefs?.emailDelivery && require("./emailService").enabled()) {
      await mail.deliver(
        category,
        "There is a new update in your secure inbox.",
        process.env.CLIENT_URL,
        { _id: recipient, ...active },
      )
    } else if (prefs?.emailPreview) await mail.preview(category, message, process.env.CLIENT_URL)
  } catch (error) {
    if (error.code !== 11000) throw error
  }
}
function publish(...args) {
  return notify(...args).catch((error) => console.error("Notification failed", error.name))
}

const sources = [
  ["Leave", "Leave"],
  ["Task", "Task", "assignedTo"],
  ["Attendance", "Attendance"],
  ["RecruitmentInterview", "Interview", "interviewers"],
  ["Payroll", "Payroll"],
  ["PerformanceReview", "Review"],
  ["LearningEnrollment", "Training"],
  ["Onboarding", "Onboarding"],
  ["AssetAllocation", "Asset"],
  ["ExitClearance", "Exit"],
]
async function collect(since, now) {
  for (const [model, category, field = "employee"] of sources) {
    const query = { updatedAt: { $gt: since, $lte: now } }
    if (model === "PerformanceReview") query.status = "Finalized"
    if (model === "Onboarding") query.status = { $ne: "Draft" }
    if (model === "Task") query.isDeleted = false
    const rows = require("../models/" + model)
      .find(query)
      .select(field + " updatedAt status")
      .lean()
    for await (const row of rows) {
      const key = row._id + "/" + row.updatedAt.getTime()
      const message =
        category === "Payroll"
          ? "Your payslip has been updated."
          : category === "Task"
            ? "A task or comment has been updated."
            : `${category} update · ${row.status || "Check your workspace"}`
      for (const id of [row[field]].flat()) await notify(id, category, key, message)
    }
  }
}

async function remind(now) {
  const due = { $gte: now, $lt: new Date(+now + 86400000) }
  const rules = [
    [
      "Task",
      "Task",
      { isDeleted: false, status: { $ne: "Completed" }, dueDate: due },
      "assignedTo",
      "dueDate",
      "Task due within 24 hours",
    ],
    [
      "LearningEnrollment",
      "Training",
      { status: { $nin: ["Completed", "Withdrawn"] }, dueDate: due },
      "employee",
      "dueDate",
      "Course due within 24 hours",
    ],
    [
      "Attendance",
      "Attendance",
      { isOpen: true, checkIn: { $lt: new Date(+now - 12 * 3600000) } },
      "employee",
      "checkIn",
      "Please check your open attendance record",
    ],
    [
      "ManagedDocument",
      "Document",
      { archivedAt: null, expiryDate: { ...due, $lt: new Date(+now + 30 * 86400000) } },
      "employee",
      "expiryDate",
      "A personal document expires within 30 days",
    ],
  ]
  for (const [name, category, filter, field, date, message] of rules) {
    for await (const row of require("../models/" + name)
      .find(filter)
      .select(field + " " + date)
      .lean()) {
      await notify(row[field], category, row._id + "/reminder/" + +row[date], message)
    }
  }
  const day = new Date(+now + 19800000).toISOString().slice(0, 10)
  const tomorrow = new Date(+now + 19800000 + 86400000).toISOString().slice(0, 10)
  const { Holiday } = require("../models/Holiday")
  for await (const event of Holiday.find({
    date: tomorrow,
    archived: false,
    $or: [
      { kind: { $in: ["Company", "Department"] } },
      {
        kind: "Regional",
        region: { $exists: true, $nin: ["", null] },
        department: { $exists: true, $nin: ["", null, "Unassigned"] },
      },
    ],
  }).lean()) {
    const scope = event.department ? { department: event.department } : {}
    if(event.eligibleIds?.length)scope.employeeId={$in:event.eligibleIds}
    for await (const user of User.find({ ...active, ...scope })
      .select("_id")
      .lean())
      await notify(
        user._id,
        "Holiday",
        event._id + "/" + tomorrow,
        "A scheduled holiday is tomorrow. Check your calendar.",
      )
  }
  const { Ticket } = require("../models/Ticket")
  const reviewers = await User.distinct("_id", { ...active, role: { $in: ["Admin", "HR"] } })
  for await (const ticket of Ticket.find({ due: { $lt: now }, resolved: null })
    .select("agent due")
    .lean()) {
    const agents =
      ticket.agent && reviewers.some((id) => String(id) === String(ticket.agent))
        ? [ticket.agent]
        : reviewers
    for (const id of agents)
      await notify(
        id,
        "Helpdesk",
        "due/" + ticket._id + "/" + +ticket.due,
        "A helpdesk ticket is past its SLA. Review overdue tickets.",
      )
  }
  for await (const asset of require("../models/AssetAllocation")
    .find({ warranty: { $gte: now, $lt: new Date(+now + 30 * 86400000) }, status: { $ne: "Retired" } })
    .select("warranty")
    .lean()) {
    for (const id of reviewers)
      await notify(
        id,
        "Asset",
        "warranty/" + asset._id + "/" + +asset.warranty,
        "An equipment warranty expires within 30 days.",
      )
  }
  for (const [field, category] of [
    ["dateOfBirth", "Birthday"],
    ["joiningDate", "Anniversary"],
  ]) {
    const filter = {
      ...active,
      [field]: { $lt: new Date(day) },
      $expr: {
        $eq: [
          { $dateToString: { format: "%m-%d", date: "$" + field, timezone: "Asia/Kolkata" } },
          day.slice(5),
        ],
      },
    }
    for await (const user of User.find(filter).select("_id").lean()) {
      await notify(
        user._id,
        category,
        day,
        category === "Birthday" ? "Happy birthday!" : "Happy work anniversary!",
      )
    }
  }
}

// Re-read the durable cursor on every pass so restarts and overlapping workers share progress.
async function catchUp(now = new Date()) {
  const cursor = await Checkpoint.findById("changes").lean()
  const since = cursor?.through || new Date(+now - 3600000)
  if (since >= now) return
  await collect(since, now)
  await Checkpoint.updateOne({ _id: "changes" }, { $max: { through: now } }, { upsert: true })
}

function startNotifications() {
  let next = 0
  let busy = false
  const tick = async () => {
    if (busy) return
    busy = true
    const now = new Date()
    try {
      await catchUp(now)
      if (+now >= next) {
        await remind(now)
        next = +now + 3600000
      }
    } catch (error) {
      console.error("Notification worker", error.name)
    } finally {
      busy = false
    }
  }
  void tick()
  const timer = setInterval(tick, 30000)
  timer.unref()
  return timer
}
module.exports = { changes, notify, publish, startNotifications, remind, collect, catchUp }
