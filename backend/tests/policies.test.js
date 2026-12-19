const test = require("node:test")
const assert = require("node:assert/strict")
const salary = require("../utils/salaryCalculator")
test("explicit amounts preserve paise and optional components default to zero", () => {
  assert.equal(
    salary({ basicSalary: "100.01", professionalTax: 1, arrears: "0.02", overtimePay: "2.30" })
      .netSalary,
    101.33,
  )
  assert.equal(salary({ basicSalary: 250 }).netSalary, 250)
  assert.throws(() => salary({ basicSalary: 2, professionalTax: 3 }))
})
