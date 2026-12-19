const test = require("node:test")
const assert = require("node:assert/strict")
const { conflict } = require("../routes/workflowsRoutes")
test("overlap requires a common interviewer and excludes adjacent slots", () => {
  const a = { startsAt: 10, endsAt: 12, interviewers: ["a", "b"] }
  assert.ok(conflict(a, { ...a, interviewers: ["b"] }))
  assert.ok(!conflict(a, { ...a, interviewers: ["c"] }))
  assert.ok(!conflict(a, { ...a, startsAt: 12, endsAt: 13 }))
})
test("alternate interview day skips other meetings for the panel", () => {
  const { alternative } = require("../routes/workflowsRoutes")
  const a = {
    startsAt: new Date("2026-12-01T05:00:00Z"),
    endsAt: new Date("2026-12-01T06:00:00Z"),
    interviewers: ["a"],
  }
  const b = { ...a, startsAt: new Date(+a.startsAt + 86400000), endsAt: new Date(+a.endsAt + 86400000) }
  assert.equal(alternative(a, [a, b]).toISOString(), "2026-12-03T05:00:00.000Z")
})
