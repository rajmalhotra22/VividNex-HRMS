const Payroll = require("../models/Payroll")
const { requireValue } = require("./workspace")
function journal(month, rows) {
  const groups = new Map()
  for (const row of rows) {
    const department = row.department || "Unassigned"
    const group = groups.get(department) || {
      salary: 0,
      deductions: 0,
      net: 0,
      reimbursements: 0,
      records: 0,
    }
    const [gross, deductions, net] = [row.grossSalary, row.totalDeductions, row.netSalary].map(
      (value) => {
        requireValue(
          Number.isFinite(value) &&
            value >= 0 &&
            Math.abs(value * 100 - Math.round(value * 100)) < 0.0001,
          "Review payroll precision",
          409,
        )
        return Math.round(value * 100)
      },
    )
    const reimbursement = row.reimbursementPaise ?? 0
    requireValue(
      gross === net + deductions && Number.isSafeInteger(reimbursement) && reimbursement >= 0,
      "Resolve payroll discrepancies before export",
      409,
    )
    group.salary += gross
    group.net += net
    group.deductions += deductions
    group.reimbursements += reimbursement
    group.records++
    requireValue(
      Number.isSafeInteger(group.salary + group.reimbursements),
      "Journal amount exceeds supported precision",
      409,
    )
    groups.set(department, group)
  }
  const lines = []
  for (const [department, g] of groups) {
    const add = (account, debitPaise, creditPaise) =>
      lines.push({ department, records: g.records, account, debitPaise, creditPaise })
    add("Gross compensation", g.salary, 0)
    add("Salary payable", 0, g.net)
    add("Deduction clearing", 0, g.deductions)
    if (g.reimbursements) {
      add("Expense clearing", g.reimbursements, 0)
      add("Reimbursement payable", 0, g.reimbursements)
    }
  }
  return { format: "VividNex payroll journal v1", month, currency: "INR", lines }
}
async function exportJournal(req, res) {
  const month = req.query.month
  requireValue(typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month))
  const rows = await Payroll.find({
    month,
    $or: [{ approvedAt: { $type: "date" } }, { status: "Paid" }],
  })
    .select("department grossSalary totalDeductions netSalary reimbursementPaise -_id")
    .sort({ department: 1 })
    .lean()
  requireValue(rows.length, "No approved payroll for this month", 404)
  res
    .set("Cache-Control", "private, no-store")
    .attachment("journal-" + month + ".json")
    .json(journal(month, rows))
}
module.exports = { journal, exportJournal }
