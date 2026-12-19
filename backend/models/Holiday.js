const { define, day, text, requireValue } = require("../services/workspace")
const kinds = ["Company", "Department", "Regional", "Optional", "Restricted", "Event"]
const Holiday = define(
  "Holiday",
  {
    kind: { type: String, enum: kinds },
    date: String,
    title: String,
    department: String,
    region: String,
    eligibleIds: [String],
    archived: { type: Boolean, default: false },
  },
  (s) =>
    s.index(
      { date: 1, title: 1, department: 1 },
      { unique: true, partialFilterExpression: { archived: false } },
    ),
)
const Week = define("WorkingWeek", { key: { type: String, unique: true }, off: [Number] })
function parse(row) {
  requireValue(row && kinds.includes(row.kind))
  const raw = Array.isArray(row.eligibleIds)
    ? row.eligibleIds
    : row.eligibleIds
      ? text(row.eligibleIds, 15000).split(",")
      : []
  const eligibleIds = [...new Set(raw.map((id) => text(id, 60).toUpperCase()))]
  requireValue(
    eligibleIds.length <= 250 &&
      (!eligibleIds.length ||
        (row.kind === "Regional" &&
          typeof row.region === "string" &&
          row.region.trim() &&
          typeof row.department === "string" &&
          row.department.trim())),
    "Employee lists require a regional closure with a department and region",
  )
  return {
    eligibleIds,
    title: text(row.title, 120),
    kind: row.kind,
    date: day(row.date),
    region: row.kind === "Regional" ? text(row.region || "", 80, 0) : "",
    department:
      row.kind === "Department" ||
      (["Regional", "Optional", "Restricted"].includes(row.kind) && row.department)
        ? text(row.department, 80)
        : "",
  }
}
const closures = (department) => ({
  archived: false,
  $or: [
    { kind: "Company" },
    { kind: "Department", department: department || "Unassigned" },
    ...(department && department !== "Unassigned"
      ? [{ kind: "Regional", department, region: { $exists: true, $nin: ["", null] } }]
      : []),
  ],
})
function eligibility(employeeId) {
  return {
    $or: [{ "eligibleIds.0": { $exists: false } }, ...(employeeId ? [{ eligibleIds: employeeId }] : [])],
  }
}
async function calendar(department, from, to, employeeId) {
  const date = { $gte: from }
  if (to) date.$lte = to
  const [holidays, week] = await Promise.all([
    Holiday.distinct("date", { $and: [closures(department), eligibility(employeeId)], date }),
    Week.findOne({ key: "company" }),
  ])
  return { holidays, off: week?.off }
}
module.exports = { Holiday, Week, parse, closures, calendar, kinds, eligibility }
