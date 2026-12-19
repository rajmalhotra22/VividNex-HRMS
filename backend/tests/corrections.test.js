const test = require("node:test")
const assert = require("node:assert/strict")
const { punches } = require("../routes/correctionsRoutes")
test("correction time validation handles overnight punches and impossible breaks", () => {
  const body = { date: "2020-02-29", start: "23:30", end: "01:30", minutes: "30" }
  const p = punches(body)
  assert.equal((p.checkOut - p.checkIn) / 1000 - p.breakSeconds, 5400)
  assert.throws(() => punches({ ...body, minutes: 120 }))
  assert.throws(() => punches({ ...body, date: "2021-02-29" }))
})
