const test = require("node:test")
const assert = require("node:assert/strict")
const { occurrences } = require("../services/milestones")
test("celebrations omit birth year, joining day and non-existent leap dates", () => {
  const user = { name: "Test", dateOfBirth: new Date("2000-02-29"), joiningDate: new Date("2027-12-31") }
  assert.deepEqual(occurrences(user, "2027-01-01", "2027-12-31"), [])
  assert.deepEqual(occurrences(user, "2028-02-01", "2028-03-01"), [
    { date: "2028-02-29", title: "Birthday · Test" },
  ])
})
