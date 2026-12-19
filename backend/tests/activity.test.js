const test = require("node:test")
const assert = require("node:assert/strict")
const { entry } = require("../middleware/activity")
test("audit excludes secrets, object identifiers, payloads and anonymous feedback", () => {
  const request = {
    route: { path: "/:id/download" },
    user: { _id: "me" },
    method: "GET",
    body: { password: "private" },
    originalUrl: "/api/documents/private/download?secret=private",
  }
  assert.deepEqual(entry(request, { statusCode: 200 }), {
    actor: "me",
    method: "GET",
    module: "documents",
    route: "/:id/download",
    status: 200,
  })
  assert.equal(
    entry(
      { ...request, originalUrl: "/api/engagement/id/respond", route: { path: "/:id/respond" } },
      {},
    ),
    null,
  )
})
test("activity verification binds status, time and document identity", () => {
  const { signature, verify } = require("../middleware/activity")
  const key = require("node:crypto").randomBytes(32)
  const entry = {
    _id: "one",
    createdAt: new Date(),
    method: "POST",
    module: "tasks",
    route: "/",
    status: 201,
  }
  assert.equal(verify(entry, key), "Unsigned")
  entry.signature = signature(entry, key)
  assert.equal(verify(entry, key), "Verified")
  for (const change of [{ status: 200 }, { _id: "two" }, { createdAt: new Date(0) }])
    assert.equal(verify({ ...entry, ...change }, key), "Mismatch")
})
