const mongoose = require("mongoose")
const { Roster, Shift, interval } = require("../models/Roster")
const User = require("../models/User")
const Attendance = require("../models/Attendance")
const { calendar } = require("../models/Holiday")
const { day, text, today, same, staff, requireValue, number } = require("./workspace")
const { publish } = require("./notifications")

function shiftDays(date, end) {
  const last = require("../utils/attendanceTime").getIndiaDate(new Date(+end - 1))
  return last === date ? [date] : [date, last]
}
async function checkLeave(employee, dates, session) {
  const conflict = await require("../models/Leave")
    .exists({ employee, status: "Approved", totalDays: { $ne: 0.5 }, workingDates: { $in: dates } })
    .session(session)
  requireValue(!conflict, "Approved leave overlaps this shift", 409)
}
const active = { isActive: true, isDeleted: { $ne: true }, accountActivated: true }
function maySchedule(user, department) {
  return (
    staff(user) ||
    (user.role === "Manager" &&
      department &&
      department !== "Unassigned" &&
      department === user.department)
  )
}
function rotation(start, weeks, templates, off, holidays) {
  const work = []
  const date = new Date(day(start))
  for (let n = 0; n < weeks * 7; n++) {
    const dateString = date.toISOString().slice(0, 10)
    if (!off.includes(date.getUTCDay()) && !holidays.includes(dateString))
      work.push({ date: dateString, template: templates[Math.floor(n / 7) % templates.length] })
    date.setUTCDate(date.getUTCDate() + 1)
  }
  return work
}
async function bulk(user, input) {
  const department = text(input.department, 80)
  requireValue(maySchedule(user, department), "Department unavailable", 403)
  const start = day(input.start)
  requireValue(start >= today(), "Choose today or a future date")
  const weeks = number(input.weeks, 1, 8)
  const sequence = text(input.sequence, 500)
    .split(",")
    .map((n) => text(n, 60))
  const shifts = await Shift.find({ name: { $in: sequence } })
  const templates = sequence.map((name) => shifts.find((s) => s.name === name))
  requireValue(templates.every(Boolean), "Use exact template names separated by commas")
  const { holidays, off: defaults = [0, 6] } = await calendar(
    department,
    start,
    new Date(Date.parse(start) + weeks * 7 * 86400000).toISOString().slice(0, 10),
  )
  const off = input.off
    ? text(input.off, 20)
        .split(",")
        .map((v) => number(v.trim(), 0, 6))
    : defaults
  const work = rotation(start, weeks, templates, off, holidays)
  requireValue(work.length, "No working dates in this rotation")
  const ids = input.employees
    ? text(input.employees, 1500)
        .split(",")
        .map((id) => text(id, 60).toUpperCase())
    : []
  const filter = { ...active, department, ...(ids.length ? { employeeId: { $in: ids } } : {}) }
  if (!staff(user)) filter._id = { $ne: user._id }
  const result = await mongoose.connection.transaction(async (session) => {
    const people = await User.find(filter)
      .sort({ _id: 1 })
      .select("employeeId")
      .limit(251)
      .session(session)
    requireValue(
      people.length && (!ids.length || people.length === new Set(ids).size),
      "Check team and employee IDs. Managers cannot include themselves.",
    )
    requireValue(people.length * work.length <= 250, "Use a smaller batch of up to 250 shifts")
    const employees = people.map((p) => p._id)
    await User.updateMany({ _id: { $in: employees } }, { $inc: { __v: 1 } }, { session })
    const restricted = await require("../models/Holiday")
      .Holiday.find({
        department,
        kind: "Regional",
        archived: false,
        date: { $in: work.map((w) => w.date) },
        "eligibleIds.0": { $exists: true },
      })
      .select("date eligibleIds")
      .session(session)
      .lean()
    const skipped = new Set(restricted.flatMap((h) => h.eligibleIds.map((id) => id + "/" + h.date)))
    const rows = people.flatMap((p) =>
      work
        .filter((w) => !skipped.has(p.employeeId + "/" + w.date))
        .map(({ date, template }) => ({
          employee: p._id,
          employeeId: p.employeeId,
          department,
          date,
          ...interval(date, template),
          history: [{ author: user.name, action: "Rotation · " + template.name + " · " + date }],
        })),
    )
    requireValue(rows.length, "All shifts fall on regional closures")
    const collision = { $or: rows.map(({ employee, date }) => ({ employee, date })) }
    requireValue(
      !(await Attendance.exists(collision).session(session)) &&
        !(await Roster.exists(collision).session(session)),
      "Existing attendance or shift. No rotation saved.",
      409,
    )
    const overlap = await require("../models/Leave")
      .exists({
        status: "Approved",
        totalDays: { $ne: 0.5 },
        $or: rows.map((r) => ({
          employee: r.employee,
          workingDates: { $in: shiftDays(r.date, r.ends) },
        })),
      })
      .session(session)
    requireValue(!overlap, "Approved leave overlaps a shift", 409)
    const created = await Roster.insertMany(rows, { session, ordered: true })
    return {
      employees: [...new Set(rows.map((row) => String(row.employee)))],
      count: created.length,
      key: created[0]._id,
    }
  })
  await Promise.all(
    result.employees.map((id) =>
      publish(id, "Shift", "rotation/" + result.key, "New rotation starting " + start),
    ),
  )
  return { count: result.count }
}

// Both records carry a matching request. Neither side can be moved during review.
async function swap(user, id, input) {
  const { action } = input
  const result = await mongoose.connection.transaction(async (session) => {
    const row = await Roster.findById(id).session(session)
    requireValue(row, "Shift unavailable", 404)
    const mine = same(row.employee, user._id)
    const invite = action === "Invite"
    if (invite)
      requireValue(
        mine && !row.swap?.peer && !row.request && row.date >= today(),
        "Cannot offer this shift",
        409,
      )
    else
      requireValue(
        row.swap?.peer && (mine || maySchedule(user, row.department)),
        "Swap unavailable",
        403,
      )
    const peer = await Roster.findOne(
      invite
        ? {
            employeeId: text(input.employeeId, 60).toUpperCase(),
            department: row.department,
            date: row.date,
          }
        : { _id: row.swap.peer, date: row.date, department: row.department },
    ).session(session)
    requireValue(
      peer &&
        !same(peer.employee, row.employee) &&
        (invite
          ? !peer.request && !peer.swap?.peer && peer.shift !== row.shift
          : same(peer.swap?.peer, row._id)),
      "No matching swap is available",
      409,
    )
    const ids = [row.employee, peer.employee]
    const checkTeam = { _id: { $in: ids }, ...active, department: row.department }
    const decline = action === "Decline"
    if (!decline) {
      requireValue(
        row.date >= today() && row.starts > new Date() && peer.starts > new Date(),
        "A shift has already started",
        409,
      )
      const locked = await User.updateMany(checkTeam, { $inc: { __v: 1 } }, { session })
      requireValue(locked.matchedCount === 2, "Team membership changed", 409)
      await checkLeave(row.employee, shiftDays(row.date, peer.ends), session)
      await checkLeave(peer.employee, shiftDays(peer.date, row.ends), session)
      requireValue(
        !(await Attendance.exists({ employee: { $in: ids }, date: row.date }).session(session)),
        "Attendance or leave already recorded",
        409,
      )
    }
    if (invite) {
      row.swap = { peer: peer._id, employeeId: peer.employeeId, shift: peer.shift, state: "Offered" }
      peer.swap = { peer: row._id, employeeId: row.employeeId, shift: row.shift, state: "Invited" }
    } else if (action === "Accept") {
      requireValue(mine && row.swap.state === "Invited", "Only the invited colleague can accept", 403)
      row.swap.state = peer.swap.state = "Pending review"
    } else {
      if (!decline) {
        requireValue(
          action === "Approve" &&
            !mine &&
            !same(peer.employee, user._id) &&
            maySchedule(user, row.department) &&
            row.swap.state === "Pending review",
          "Independent approval required",
          403,
        )
        // Exchange the full snapshots so stored grace, breaks and overtime rules stay intact.
        for (const key of ["starts", "ends", "shift", "slots", "grace", "breakMinutes", "overtime"]) {
          const saved = key === "slots" ? [...row.slots] : row[key]
          row[key] = key === "slots" ? [...peer.slots] : peer[key]
          peer[key] = saved
        }
      }
      row.swap = peer.swap = undefined
    }
    for (const item of [row, peer]) {
      item.history.push({ action: "Swap · " + action + " · " + item.shift, author: user.name })
      await item.save({ session })
    }
    return { ids, key: row._id + "/" + row.__v, date: row.date }
  })
  for (const employee of result.ids)
    await publish(employee, "Shift", "swap/" + result.key, "Swap · " + action + " · " + result.date)
}
module.exports = { bulk, rotation, swap, maySchedule, checkLeave, shiftDays }
