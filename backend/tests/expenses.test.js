const test = require("node:test")
const assert = require("node:assert/strict")
const { actions } = require("../routes/expensesRoutes")
const { number } = require("../services/workspace")
test("no self-approval, cross-department approval or fractional paise", () => {
  const row = { employee: "one", department: "Sales", status: "Submitted" }
  const manager = { _id: "one", department: "Sales", role: "Manager" }
  assert.deepEqual(actions(row, manager), ["Cancel"])
  assert.deepEqual(actions(row, { ...manager, _id: "two", department: "IT" }), [])
  assert.ok(actions(row, { ...manager, _id: "two" }).includes("Manager Approval"))
  assert.throws(() => number("1.2", 1))
  assert.throws(() => number("9007199254740992", 1))
})
