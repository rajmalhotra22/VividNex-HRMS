const { router, hr, today, number, text } = require("../services/workspace")
const { report } = require("../services/reporting")
const api = router()
api.use(hr)
const extra = ["Headcount", "Reporting changes", "Survey participation"]
const metrics = [
  "Hiring",
  "Skill gaps",
  "Department attrition",
  ...extra,
  "Exits",
  "Productivity",
  "Late",
  "Overtime",
  "Training",
  "Tasks",
]
function months(now) {
  const date = new Date(now.slice(0, 7) + "-01")
  return Array.from({ length: 12 }, (_, i) =>
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 12 + i, 1)).toISOString().slice(0, 7),
  )
}
function forecast(rows, periods, rate = false) {
  const series = periods.map((m) => rows.find((row) => row.group === m)?.records)
  const valid = series.filter((n) =>
    rate ? Number.isFinite(n) && n > 0 && n < 100 : Number.isSafeInteger(n) && n >= 5,
  ).length
  if (valid !== 12 || series.length !== 12) return { valid }
  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length
  const errors = series.slice(3).map((n, i) => Math.abs(n - mean(series.slice(i, i + 3))))
  const estimate = mean(series.slice(-3))
  return {
    valid,
    estimate: rate ? +estimate.toFixed(2) : Math.round(estimate),
    worstError: +Math.max(...errors).toFixed(2),
    mae: +mean(errors).toFixed(1),
    inputs: series.slice(-3),
  }
}
api.get("/", async (req, res) => {
  const period = today().slice(0, 7)
  const periods = months(today())
  const metric = metrics.includes(req.query.metric) ? req.query.metric : "Hiring"
  if (metric === "Department attrition") {
    const department = req.query.department ? text(req.query.department, 100) : ""
    const result = department
      ? await require("../services/attritionHistory").monthlyRates(department, periods)
      : { rows: [], note: "Enter an exact department name to review its opening workforce." }
    return res.json({
      metrics,
      metric,
      period,
      department,
      ...result,
      ...forecast(result.rows, periods, true),
    })
  }
  if (metric === "Skill gaps") {
    const benchmark = req.query.benchmark ? number(req.query.benchmark, 2, 5) : null
    if (!benchmark)
      return res.json({
        metrics,
        metric,
        period,
        rows: [],
        valid: 0,
        note: "Choose an assessment benchmark. No target is assumed.",
      })
    const rows = await require("../models/PerformanceSkill").aggregate([
      {
        $match: {
          assessedAt: {
            $gte: new Date(periods[0] + "-01T00:00:00+05:30"),
            $lt: new Date(period + "-01T00:00:00+05:30"),
          },
          assessedRating: { $gte: 1, $lt: benchmark },
        },
      },
      {
        $group: {
          _id: {
            employee: "$employee",
            month: { $dateToString: { date: "$assessedAt", format: "%Y-%m", timezone: "Asia/Kolkata" } },
          },
        },
      },
      { $group: { _id: "$_id.month", records: { $sum: 1 } } },
      { $match: { records: { $gte: 5 } } },
      { $project: { _id: 0, group: "$_id", records: 1 } },
      { $sort: { group: 1 } },
    ])
    return res.json({
      metrics,
      metric,
      period,
      rows,
      valid: rows.length,
      note:
        "Distinct employees with an assessed rating below " +
        benchmark +
        " on at least one competency, grouped by assessment month. Only the latest stored assessment per competency is available. No forecast is produced for this incomplete history.",
    })
  }
  const result = extra.includes(metric)
    ? await require("../services/workforceHistory").history(metric, periods)
    : await report(req.user, {
        metric,
        from: periods[0] + "-01",
        to: new Date(Date.parse(period + "-01") - 86400000).toISOString().slice(0, 10),
        group: "Month",
      })
  res.json({
    metrics,
    note:
      result.note ||
      {
        Tasks:
          "Workload indicator · new tasks by creation month, excluding deleted tasks. It does not measure hours or complexity.",
        Training:
          "Training demand indicator · enrollments created each month. Required enrollments are included. Unmet demand is not measured.",
        Overtime: "Attendance entries with overtime. This counts entries, not hours.",
        Late: "Attendance entries with late arrival.",
      }[metric],
    metric,
    period,
    rows: result.rows.sort((a, b) => a.group.localeCompare(b.group)),
    ...forecast(result.rows, periods),
  })
})
module.exports = api
module.exports.forecast = forecast
module.exports.months = months
