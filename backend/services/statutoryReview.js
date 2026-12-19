const { define, ref, text, requireValue } = require("./workspace")
const Payroll = require("../models/Payroll")
const Period = define(
  "PayrollJurisdiction",
  {
    month: String,
    department: String,
    jurisdiction: String,
    reference: String,
    configuredBy: ref,
  },
  (s) => s.index({ month: 1, department: 1 }, { unique: true }),
)
function period(value) {
  requireValue(typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value), "Invalid period")
  return value
}
async function configure(req, res) {
  const month = period(req.body.month)
  const department = text(req.body.department, 100)
  requireValue(await Payroll.exists({ month, department }), "No matching department payroll")
  await Period.create({
    month,
    department,
    jurisdiction: text(req.body.jurisdiction, 100),
    reference: text(req.body.reference, 100),
    configuredBy: req.user._id,
  })
  res.sendStatus(201)
}
async function review(req, res) {
  const month = period(req.query.month)
  const departments = await Payroll.distinct("department", { month })
  const rules = await Period.find({ month }).select("department jurisdiction reference").lean()
  const results = await Payroll.aggregate([
    { $match: { month, $or: [{ approvedAt: { $type: "date" } }, { status: "Paid" }] } },
    {
      $group: {
        _id: "$department",
        records: { $sum: 1 },
        ...Object.fromEntries(
          ["pf", "esi", "tds", "professionalTax"].map((field) => [
            field,
            { $sum: { $round: [{ $multiply: [{ $ifNull: ["$" + field, 0] }, 100] }, 0] } },
          ]),
        ),
      },
    },
  ])
  const rows = rules.map((rule) => {
    const result = results.find((r) => r._id === rule.department)
    return {
      ...rule,
      records: result?.records || 0,
      ...Object.fromEntries(
        ["pf", "esi", "tds", "professionalTax"].map((field) => [field, (result?.[field] || 0) / 100]),
      ),
    }
  })
  res.json({ rows, missing: departments.filter((d) => !rules.some((r) => r.department === d)) })
}
module.exports = { configure, review }
