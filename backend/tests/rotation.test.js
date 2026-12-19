const test = require("node:test")
const assert = require("node:assert/strict")
const { rotation, maySchedule } = require("../services/scheduling")
test("weekly rotations repeat with closures and explicit days off", () => {
  const dates = rotation("2030-01-07", 3, ["Day", "Night"], [0, 6], ["2030-01-09"])
  assert.equal(dates.length, 14)
  assert.equal(dates[4].template, "Night")
  assert.equal(dates[9].template, "Day")
  assert.ok(!dates.some((d) => d.date === "2030-01-09"))
  assert.equal(maySchedule({ role: "Manager", department: "A" }, "B"), false)
})
test("a midnight finish excludes the next India calendar day", () => {
  const { shiftDays } = require("../services/scheduling")
  const start = "2090-12-31"
  assert.deepEqual(shiftDays(start, new Date("2091-01-01T00:00:00+05:30")), [start])
  assert.deepEqual(shiftDays(start, new Date("2091-01-01T00:01:00+05:30")), [start, "2091-01-01"])
})
