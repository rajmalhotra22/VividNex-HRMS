// [model, subject field, date field, numeric metric, additional filter, label]
const metrics = {
  Attrition: [],
  Engagement: [],
  "Leave balance": [],
  "Leave utilization": [],
  Reimbursements: [
    "Expense",
    "employee",
    "createdAt",
    "paise",
    { status: "Reimbursed" },
    "Reimbursed paise by submission cohort",
  ],
  Workforce: [
    "User",
    "_id",
    "joiningDate",
    null,
    { isActive: true },
    "Active employees by joining cohort",
  ],
  Hiring: ["User", "_id", "joiningDate", null, {}, "Joiners"],
  Exits: ["Offboarding", "employee", "completedAt", null, { status: "Completed" }, "Completed exits"],
  Attendance: ["Attendance", "employee", "date", "workingSeconds", {}, "Working seconds"],
  Late: ["Attendance", "employee", "date", "lateMinutes", { isLate: true }, "Minutes late"],
  Overtime: [
    "Attendance",
    "employee",
    "date",
    "overtimeMinutes",
    { overtimeMinutes: { $gt: 0 } },
    "Overtime minutes",
  ],
  Leave: [
    "Leave",
    "employee",
    "startDate",
    "totalDays",
    { status: "Approved" },
    "Approved days by start date",
  ],
  Payroll: ["Payroll", "employee", "month", "netSalary", {}, "Net pay in INR"],
  Compensation: ["Payroll", "employee", "month", "grossSalary", {}, "Gross pay in INR"],
  Tasks: ["Task", "assignedTo", "createdAt", "progress", { isDeleted: false }, "Sum of progress points"],
  Productivity: [
    "Task",
    "assignedTo",
    "completedAt",
    null,
    { status: "Completed", isDeleted: false },
    "Completed tasks",
  ],
  Recruitment: ["RecruitmentApplication", "candidate", "applicationDate", null, {}, "Applications"],
  Performance: [
    "PerformanceReview",
    "employee",
    "finalizedAt",
    "overallScore",
    { status: "Finalized" },
    "Sum of final scores",
  ],
  Training: [
    "LearningEnrollment",
    "employee",
    "createdAt",
    "progressPercentage",
    {},
    "Sum of progress points",
  ],
  Onboarding: [
    "Onboarding",
    "employee",
    "createdAt",
    null,
    { status: { $ne: "Draft" } },
    "Onboarding cases",
  ],
  Assets: ["AssetAllocation", "employee", "allocationDate", null, {}, "Allocations"],
}
const confidential = new Set([
  "Attrition",
  "Engagement",
  "Reimbursements",
  "Payroll",
  "Compensation",
  "Recruitment",
  "Exits",
])
function allowed(role) {
  return Object.keys(metrics).filter(
    (name) => ["HR", "Admin"].includes(role) || (role === "Manager" && !confidential.has(name)),
  )
}
function summarize(rows, subject, group, date, value, departments) {
  const groups = new Map()
  for (const row of rows) {
    if (!row[subject] || !row[date]) continue
    const id = String(row[subject])
    const key =
      group === "Department"
        ? departments.get(id)
        : group === "Status"
          ? row.status || "Recorded"
          : typeof row[date] === "string"
            ? row[date].slice(0, 7)
            : new Date(+row[date] + 19800000).toISOString().slice(0, 7)
    if (!key) continue
    const bucket = groups.get(key) || { group: key, people: new Set(), records: 0, total: 0 }
    bucket.people.add(id)
    bucket.records++
    bucket.total += value ? Number(row[value] || 0) : 1
    groups.set(key, bucket)
  }
  return [...groups.values()]
    .filter((b) => b.people.size >= 5)
    .map((b) => ({
      ...b,
      people: b.people.size,
      total: +b.total.toFixed(2),
      average: +(b.total / b.records).toFixed(2),
    }))
}
async function report(user, options) {
  const { metric, from, to, group, employees = [], departments = [] } = options
  if (
    !allowed(user.role).includes(metric) ||
    !(metric === "Engagement" ? ["Survey"] : ["Month", "Status", "Department"]).includes(group) ||
    ![from, to].every(require("../utils/leavePolicy").isValidDate) ||
    from > to ||
    ![employees, departments].every(
      (a) => Array.isArray(a) && a.length <= 500 && a.every((v) => typeof v === "string"),
    )
  )
    return null
  const [model, subject, date, value, additional, label] = metrics[metric]
  const filter = {}
  if (user.role === "Manager") {
    if (!user.department || user.department === "Unassigned") return null
    filter.department = user.department
  } else if (departments.length) filter.department = { $in: departments }
  if (employees.length) filter.employeeId = { $in: employees }
  if (metric === "Engagement")
    return employees.length || departments.length
      ? null
      : require("./cohortReports").engagement(from, to)
  if (metric === "Attrition")
    return group === "Department" && !employees.length && to <= require("./workspace").today()
      ? require("./cohortReports").attrition(filter, from, to)
      : null
  if (metric.startsWith("Leave ")) {
    if (group !== "Department") return null
    return annualLeave(filter, +to.slice(0, 4), metric)
  }
  const query = { ...additional, [subject]: { $ne: null } }
  if (metric === "Recruitment" && (employees.length || departments.length || group === "Department"))
    return null
  query[date] =
    date === "month"
      ? { $gte: from.slice(0, 7), $lte: to.slice(0, 7) }
      : date === "date" || date === "startDate"
        ? { $gte: from, $lte: to }
        : {
            $gte: new Date(from + "T00:00:00+05:30"),
            $lt: new Date(+new Date(to + "T00:00:00+05:30") + 86400000),
          }
  const source = require("../models/" + model)
  const pipeline = [{ $match: query }]
  let department = "$department"
  if (model === "User") pipeline.push({ $match: filter })
  else if (metric !== "Recruitment") {
    // Apply the current department and employee scope before counting any records.
    pipeline.push(
      {
        $lookup: {
          from: require("../models/User").collection.name,
          localField: subject,
          foreignField: "_id",
          pipeline: [{ $match: filter }, { $project: { department: 1 } }],
          as: "person",
        },
      },
      { $unwind: "$person" },
    )
    department = "$person.department"
  }
  const month =
    source.schema.path(date).instance === "String"
      ? { $substrBytes: ["$" + date, 0, 7] }
      : { $dateToString: { date: "$" + date, format: "%Y-%m", timezone: "Asia/Kolkata" } }
  const key =
    group === "Month"
      ? month
      : group === "Department"
        ? department
        : { $ifNull: ["$status", "Recorded"] }
  // Count distinct people using a first grouping, avoiding a large array of IDs per group.
  pipeline.push(
    {
      $group: {
        _id: { key, person: "$" + subject },
        records: { $sum: 1 },
        total: { $sum: value ? "$" + value : 1 },
      },
    },
    {
      $group: {
        _id: "$_id.key",
        people: { $sum: 1 },
        records: { $sum: "$records" },
        total: { $sum: "$total" },
      },
    },
    { $match: { people: { $gte: 5 }, _id: { $nin: [null, ""] } } },
    {
      $project: {
        _id: 0,
        group: "$_id",
        people: 1,
        records: 1,
        total: { $round: ["$total", 2] },
        average: { $round: [{ $divide: ["$total", "$records"] }, 2] },
      },
    },
  )
  return { label, rows: await source.aggregate(pipeline).option({ maxTimeMS: 15000 }) }
}

async function annualLeave(filter, year, metric) {
  const { policy, Entry, entitlement } = require("./leaveCredits")
  const { limits, rules } = await policy(year)
  const changes = new Map()
  for await (const entry of Entry.find({ year }).select("employee type action days").lean()) {
    const key = String(entry.employee)
    if (!changes.has(key)) changes.set(key, [])
    changes.get(key).push(entry)
  }
  const balance = metric === "Leave balance"
  const people = await require("../models/User")
    .aggregate([
      {
        $match: {
          ...filter,
          isActive: true,
          isDeleted: { $ne: true },
          joiningDate: { $lt: new Date(year + 1 + "-01-01T00:00:00+05:30") },
        },
      },
      {
        $lookup: {
          from: require("../models/Leave").collection.name,
          localField: "_id",
          foreignField: "employee",
          pipeline: [
            {
              $match: {
                year,
                status: { $in: balance ? ["Pending", "Manager Approved", "Approved"] : ["Approved"] },
              },
            },
            { $group: { _id: null, days: { $sum: "$totalDays" } } },
          ],
          as: "taken",
        },
      },
      { $project: { department: 1, joiningDate: 1, days: { $ifNull: [{ $first: "$taken.days" }, 0] } } },
    ])
    .option({ maxTimeMS: 15000 })
  const departments = new Map(people.map((p) => [String(p._id), p.department]))
  const rows = people.map((p) => {
    const entries = changes.get(String(p._id)) || []
    const allowance = Object.entries(limits).reduce(
      (sum, [type, limit]) =>
        sum +
        entitlement(
          year,
          limit,
          rules.find((r) => r.type === type),
          entries.filter((e) => e.type === type),
          p.joiningDate,
        ).total,
      0,
    )
    return { ...p, year, days: balance ? allowance - p.days : p.days }
  })
  return {
    label:
      year +
      (balance ? " available days after pending and approved leave" : " approved days used") +
      " · based on configured accrual and recorded adjustments",
    rows: summarize(rows, "_id", "Department", "year", "days", departments),
  }
}
module.exports = { allowed, report, summarize }
