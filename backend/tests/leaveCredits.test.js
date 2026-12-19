const test = require("node:test")
const assert = require("node:assert/strict")
const { entitlement, days } = require("../services/leaveCredits")
test("monthly leave uses complete months, annual cap and half-day adjustments", () => {
  const credit = (date) =>
    entitlement(
      2025,
      5,
      { monthly: 1.5 },
      [
        { action: "Carry", days: 1 },
        { action: "Encash", days: 0.5 },
      ],
      new Date("2025-02-12"),
      date,
    )
  assert.equal(credit("2025-03-01").earned, 0)
  assert.equal(credit("2025-04-01").earned, 1.5)
  assert.equal(credit("2025-12-01").total, 5.5)
  assert.equal(entitlement(2025, 10, null, [], null).total, 10)
  assert.throws(() => days("0.1"))
})
