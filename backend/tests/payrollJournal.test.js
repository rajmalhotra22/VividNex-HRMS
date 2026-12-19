const test = require("node:test")
const assert = require("node:assert/strict")
const { journal } = require("../services/payrollJournal")
test("journal balances to paise, separates reimbursements and rejects inconsistent payroll", () => {
  const row = {
    department: "QA",
    grossSalary: 19.85,
    netSalary: 16.8,
    totalDeductions: 3.05,
    reimbursementPaise: 25,
    employeeName: "Private",
  }
  const result = journal("2026-01", [row, row])
  assert.equal(result.lines.length, 5)
  assert.equal(
    result.lines.reduce((sum, r) => sum + r.debitPaise - r.creditPaise, 0),
    0,
  )
  assert.doesNotMatch(JSON.stringify(result), /Private/)
  assert.throws(() => journal("2026-01", [{ ...row, netSalary: 99 }]))
})
