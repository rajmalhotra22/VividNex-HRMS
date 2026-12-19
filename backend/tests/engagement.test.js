const test = require("node:test")
const assert = require("node:assert/strict")
const { summary } = require("../models/Engagement")
test("no live or small survey aggregates, eNPS uses all votes", () => {
  const p = { kind: "eNPS", voters: [1, 2, 3, 4], total: 35, net: -1 }
  assert.equal(summary({ ...p, closed: true }), null)
  p.voters.push(5)
  assert.equal(summary(p), null)
  assert.deepEqual(summary({ ...p, closed: true }), { mean: 7, eNPS: -20, responses: 5 })
})
