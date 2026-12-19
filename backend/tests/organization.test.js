const test = require("node:test")
const assert = require("node:assert/strict")
const { valid } = require("../routes/organizationRoutes")
test("manager links reject self and indirect cycles", () => {
  const links = new Map([
    ["a", "b"],
    ["b", "c"],
  ])
  assert.ok(valid(links, "a"))
  links.set("c", "a")
  assert.ok(!valid(links, "c"))
  links.set("a", "a")
  assert.ok(!valid(links, "a"))
})
