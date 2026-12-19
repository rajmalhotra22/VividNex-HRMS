const { validate } = require("../config/environment")
const test = require("node:test")
const assert = require("node:assert/strict")
test("production requires an exact HTTPS origin, signing key and database URI", () => {
  const base = {
    NODE_ENV: "production",
    CLIENT_URL: "https://hr.example.invalid",
    MONGO_URI: "mongodb://127.0.0.1/test",
    JWT_SECRET: "X".repeat(32),
  }
  assert.equal(validate(base), 5001)
  for (const invalid of [
    { CLIENT_URL: "http://localhost:5173" },
    { CLIENT_URL: base.CLIENT_URL + "/" },
    { MONGO_URI: "" },
    { JWT_SECRET: "short" },
    { PORT: "0" },
    { AI_ENABLED: "true" },
    { LOGIN_CAPTCHA: "1" },
    { ATTENDANCE_IMPORT: "always" },
    { ACTIVITY_SIGNING_KEY: "short" },
    { ACTIVITY_SIGNING_KEY: base.JWT_SECRET },
    { NOTIFICATIONS_ENABLED: "never" },
  ])
    assert.throws(() => validate({ ...base, ...invalid }))
})
