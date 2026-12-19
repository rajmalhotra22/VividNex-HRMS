const test = require("node:test")
const assert = require("node:assert/strict")
const User = require("../models/User")
const recovery = require("../services/recovery")
test("recovery stores a digest and clears both the token and session on atomic redemption", async (t) => {
  let token, stored
  t.mock.method(require("../services/mailPreview"), "preview", async (c, m, url) => {
    token = url.split("#")[1]
  })
  t.mock.method(User, "updateOne", async (filter, update) => {
    if (filter.email) {
      stored = update.$set.resetPasswordToken
      return { matchedCount: 1 }
    }
    assert.ok(filter.resetPasswordExpires.$gt instanceof Date)
    assert.equal(update.$set.sessionId, null)
    assert.equal(update.$unset.resetPasswordToken, 1)
    return { modifiedCount: Number(filter.resetPasswordToken === stored) }
  })
  await recovery.request("person@example.invalid")
  assert.notEqual(token, stored)
  const password = "synthetic-fixture-only"
  assert.ok(await recovery.redeem({ token, password, confirmation: password }))
  assert.ok(!(await recovery.redeem({ token, password: "short", confirmation: "short" })))
})
