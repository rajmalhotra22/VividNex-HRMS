const { define, ref, day, requireValue } = require("../services/workspace")
const Shift = define("Shift", {
  name: { type: String, unique: true },
  kind: String,
  start: String,
  end: String,
  grace: Number,
  breakMinutes: Number,
  overtime: Number,
})
const Roster = define(
  "Roster",
  {
    employee: ref,
    employeeId: String,
    department: String,
    date: String,
    shift: String,
    starts: Date,
    ends: Date,
    grace: Number,
    breakMinutes: Number,
    overtime: Number,
    slots: [Number],
    request: String,
    swap: {
      peer: { type: require("mongoose").Schema.Types.ObjectId, ref: "Roster" },
      employeeId: String,
      shift: String,
      state: String,
    },
    history: [{ action: String, author: String, at: { type: Date, default: Date.now } }],
  },
  (schema) => {
    schema.index({ employee: 1, date: 1 }, { unique: true })
    schema.index({ employee: 1, slots: 1 }, { unique: true })
  },
)
function interval(date, shift) {
  const time = (t) => {
    requireValue(/^([01]\d|2[0-3]):[0-5]\d$/.test(t), "Enter time as HH:mm")
    return new Date(day(date) + "T" + t + ":00+05:30")
  }
  const starts = time(shift.start),
    ends = time(shift.end)
  requireValue(+starts !== +ends, "Start and end must differ")
  if (ends < starts) ends.setUTCDate(ends.getUTCDate() + 1)
  const minutes = (ends - starts) / 60000
  requireValue(shift.breakMinutes < minutes, "Break exceeds shift length")
  // Each minute is reserved in the unique employee + slots index, including after midnight.
  return {
    starts,
    ends,
    slots: Array.from({ length: minutes }, (_, i) => +starts / 60000 + i),
    shift: shift.name,
    grace: shift.grace,
    breakMinutes: shift.breakMinutes,
    overtime: shift.overtime,
  }
}
module.exports = { Shift, Roster, interval }
