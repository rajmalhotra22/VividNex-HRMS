const mongoose = require("mongoose")
const {
  router,
  hr,
  define,
  ref,
  staff,
  day,
  text,
  requireValue,
  number,
  same,
} = require("../services/workspace")
const Attendance = require("../models/Attendance")
const { Roster } = require("../models/Roster")
const { calendar } = require("../models/Holiday")
const { calculateStatus, calculateLateMinutes } = require("../utils/attendanceTime")
const api = router()
const Correction = define(
  "AttendanceCorrection",
  {
    employee: ref,
    deviceEvent: { type: String, unique: true, sparse: true },
    importedBy: ref,
    employeeId: String,
    department: String,
    date: String,
    checkIn: Date,
    checkOut: Date,
    breakSeconds: Number,
    reason: String,
    status: { type: String, default: "Pending" },
    reviewer: ref,
    decision: String,
    before: Object,
  },
  (s) =>
    s.index({ employee: 1, date: 1 }, { unique: true, partialFilterExpression: { status: "Pending" } }),
)
function punches(body) {
  const date = day(body.date)
  const read = (value) => {
    requireValue(/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
    return new Date(date + "T" + value + ":00+05:30")
  }
  const checkIn = read(body.start)
  const checkOut = read(body.end)
  if (checkOut < checkIn) checkOut.setUTCDate(checkOut.getUTCDate() + 1)
  const breakSeconds = number(body.minutes, 0, 1440) * 60
  requireValue(
    checkOut <= new Date() && checkOut - checkIn > breakSeconds * 1000,
    "Check times and break duration",
  )
  return { date, checkIn, checkOut, breakSeconds }
}
async function scope(u) {
  if (staff(u)) return {}
  if (u.role === "Manager" && u.department && u.department !== "Unassigned") {
    const team = await require("../models/User").distinct("_id", {
      department: u.department,
      isDeleted: { $ne: true },
    })
    return { department: u.department, employee: { $in: team } }
  }
  return { employee: u._id }
}
api.get("/", async (req, res) =>
  res.json({
    importEnabled: staff(req.user) && process.env.ATTENDANCE_IMPORT === "true",
    items: await Correction.find(await scope(req.user))
      .select("-before -deviceEvent")
      .sort({ createdAt: -1 })
      .limit(100),
  }),
)
api.post("/import", hr, async (req, res) => {
  requireValue(process.env.ATTENDANCE_IMPORT === "true", "Attendance import disabled", 403)
  const allowed = ["employeeId", "eventId", "date", "start", "end", "minutes"]
  const rows = req.body
  requireValue(
    Array.isArray(rows) && rows.length > 0 && rows.length <= 100,
    "Send 1 to 100 paired time records",
  )
  const ids = rows.map((row) => text(row?.employeeId, 60).toUpperCase())
  const users = await require("../models/User")
    .find({
      employeeId: { $in: ids },
      isDeleted: { $ne: true },
      isActive: true,
      accountActivated: true,
    })
    .select("employeeId department")
    .lean()
  const byId = new Map(users.map((user) => [user.employeeId, user]))
  const batch = []
  for (const row of rows) {
    requireValue(
      row &&
        Object.keys(row).every((k) => allowed.includes(k)) &&
        allowed.every((k) => ["number", "string"].includes(typeof row[k])),
      "Only paired time fields are accepted",
    )
    const deviceEvent = text(row.eventId, 64)
    requireValue(/^[A-Za-z0-9_.:-]+$/.test(deviceEvent), "Invalid device event ID")
    const target = byId.get(ids[batch.length])
    requireValue(target, "Eligible employee ID required")
    batch.push({
      ...punches(row),
      employee: target._id,
      department: target.department,
      employeeId: target.employeeId,
      deviceEvent,
      importedBy: req.user._id,
      reason: "Time clock import for review",
    })
  }
  await mongoose.connection.transaction(async (session) => {
    await Correction.insertMany(batch, { session, ordered: true })
  })
  res.status(201).json({ pending: batch.length })
})
api.post("/", async (req, res) => {
  await Correction.create({
    ...punches(req.body),
    employee: req.user._id,
    employeeId: req.user.employeeId,
    department: req.user.department,
    reason: text(req.body.reason, 500, 5),
  })
  res.sendStatus(201)
})
api.post("/:id", async (req, res) => {
  const { status } = req.body
  requireValue(["Approved", "Rejected"].includes(status))
  await mongoose.connection.transaction(async (session) => {
    const row = await Correction.findOne({
      ...(await scope(req.user)),
      _id: req.params.id,
      status: "Pending",
    }).session(session)
    requireValue(
      row &&
        !same(req.user._id, row.importedBy) &&
        !same(req.user._id, row.employee) &&
        (staff(req.user) || req.user.role === "Manager"),
      "Independent reviewer required",
      403,
    )
    row.reviewer = req.user._id
    row.decision = text(req.body.decision, 500)
    row.status = status
    if (status === "Approved") {
      const { employee, date, checkIn, checkOut, breakSeconds } = row
      const subject = await require("../models/User").findOneAndUpdate(
        { _id: employee, isActive: true },
        { $inc: { __v: 1 } },
        { session },
      )
      requireValue(
        subject && (staff(req.user) || subject.department === req.user.department),
        "Employee has changed team",
        409,
      )
      const { checkLeave, shiftDays } = require("../services/scheduling")
      await checkLeave(employee, shiftDays(date, checkOut), session)
      const record = await Attendance.findOne({ employee, date }).session(session)
      requireValue(
        !record?.leaveRequest && record?.status !== "On Leave",
        "Approved leave cannot be overwritten",
        409,
      )
      requireValue(
        !(await Attendance.exists({
          employee,
          date: { $ne: date },
          checkIn: { $lt: checkOut },
          $or: [{ checkOut: { $gt: checkIn } }, { isOpen: true }],
        }).session(session)),
        "Overlapping session",
        409,
      )
      row.before = record?.toObject()
      const shift = await Roster.findOne({ employee, date }).session(session)
      const holiday = (await calendar(subject.department, date, date,subject.employeeId)).holidays.length > 0
      const workingSeconds = (checkOut - checkIn) / 1000 - breakSeconds
      const halfLeave = await require("../models/Leave")
        .findOne({ employee, workingDates: date, status: "Approved", totalDays: 0.5 })
        .session(session)
      const lateMinutes =
        halfLeave?.portion === "Morning"
          ? 0
          : shift
            ? Math.max(0, Math.ceil((checkIn - shift.starts) / 60000) - shift.grace)
            : holiday
              ? 0
              : calculateLateMinutes(checkIn)
      const updated = record || new Attendance({ employee, date })
      Object.assign(updated, {
        checkIn,
        checkOut,
        breakSeconds,
        workingSeconds,
        breakStart: null,
        holiday,
        lateMinutes,
        isLate: lateMinutes > 0,
        isOpen: false,
        halfLeave: halfLeave?.portion,
        status: halfLeave ? "Half Day" : calculateStatus(workingSeconds),
        roster: shift?._id,
        scheduledEnd: shift?.ends,
        overtimeThreshold: shift?.overtime,
        earlyMinutes:
          shift && halfLeave?.portion !== "Afternoon"
            ? Math.max(0, Math.floor((shift.ends - checkOut) / 60000))
            : 0,
        overtimeMinutes: shift
          ? Math.max(0, Math.floor((checkOut - shift.ends) / 60000) - shift.overtime)
          : 0,
      })
      await updated.save({ session })
    }
    await row.save({ session })
  })
  res.sendStatus(204)
})
module.exports = api
module.exports.punches = punches
