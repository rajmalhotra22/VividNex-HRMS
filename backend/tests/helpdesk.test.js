const test = require("node:test")
const assert = require("node:assert/strict")
const { actions, visible } = require("../routes/helpdeskRoutes").rules
test("ticket owner cannot access notes, storage keys or resolve their own complaint", () => {
  const row = {
    employee: "one",
    status: "Assigned",
    file: { key: "private", originalName: "name" },
    history: [{ internal: true }],
    toObject() {
      return { ...this }
    },
  }
  const user = { _id: "one", role: "HR" }
  assert.equal(actions(row, user).includes("Resolve"), false)
  assert.deepEqual(visible(row, user).history, [])
  assert.equal(visible(row, user).file, "name")
  row.status = "Resolved"
  assert.ok(actions(row, user).includes("Reopen"))
})
