const test = require("node:test")
const assert = require("node:assert/strict")
const { calculateLeaveDates } = require("../utils/leavePolicy")
const { parse } = require("../models/Holiday")
test("calendar honors configured weekly offs and closures without inventing dates", () => {
  assert.deepEqual(
    calculateLeaveDates("2026-12-18", "2026-12-20", { off: [5], holidays: ["2026-12-20"] }),
    ["2026-12-19"],
  )
  assert.throws(() => parse({ kind: "Company", date: "2025-02-29", title: "Closed" }))
})
