const test = require("node:test")
const assert = require("node:assert/strict")
const { build, publish } = require("../services/holidayDelivery")
const env = {
  GOOGLE_CALENDAR_ID: "team/company",
  GOOGLE_CALENDAR_TOKEN: "fixture",
  OUTLOOK_CALENDAR_ID: "team",
  OUTLOOK_CALENDAR_TOKEN: "fixture",
  HOLIDAY_WEBHOOK_URL: "https://example.invalid/hook",
  HOLIDAY_WEBHOOK_SECRET: "x".repeat(32),
}
const row = {
  _id: "1",
  kind: "Company",
  date: "2028-02-29",
  title: "Closure",
  employee: "must not leave",
}
test("calendar clients use exclusive end and require event acknowledgement", async () => {
  for (const name of ["Google Calendar", "Outlook"]) {
    await publish(name, row, env, async (url, options) => {
      assert.equal(options.redirect, "error")
      assert.equal(options.headers.Authorization, "Bearer fixture")
      assert.match(options.body, /2028-03-01/)
      assert.doesNotMatch(options.body, /must not leave/)
      return { ok: true, json: async () => ({ id: "event" }) }
    })
    await assert.rejects(publish(name, row, env, async () => ({ ok: false })))
    await assert.rejects(publish(name, row, env, async () => ({ ok: true, json: async () => ({}) })))
    assert.throws(() => build(name, { ...row, kind: "Regional" }, env))
  }
})
test("holiday webhook signs timestamp and exact JSON, never employee data", () => {
  const { headers, body } = build("Webhooks", row, env, 100)
  assert.deepEqual(Object.keys(JSON.parse(body)), ["id", "type", "date", "title"])
  assert.equal(
    headers["X-VividNex-Signature"],
    require("node:crypto")
      .createHmac("sha256", env.HOLIDAY_WEBHOOK_SECRET)
      .update("100." + body)
      .digest("hex"),
  )
})
