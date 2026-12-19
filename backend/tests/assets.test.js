const test = require("node:test")
const assert = require("node:assert/strict")
const { actions } = require("../routes/assetsRoutes")
test("inventory does not reassign active onboarding equipment or bypass approval", () => {
  const user = { role: "HR", _id: "hr" }
  assert.deepEqual(actions({ status: "Allocated", onboarding: "active" }, user), [])
  assert.deepEqual(actions({ status: "Requested", employee: user._id }, user), [])
  assert.deepEqual(
    actions({ status: "Allocated", employee: "employee" }, { role: "Employee", _id: "other" }),
    [],
  )
})
