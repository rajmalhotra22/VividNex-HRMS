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

test("Brevo production configuration requires one sender and a nonblank API key", () => {
  const env = {
    NODE_ENV: "production", CLIENT_URL: "https://hr.example.invalid",
    MONGO_URI: "mongodb://127.0.0.1/test", JWT_SECRET: "x".repeat(32), PORT: "10000",
    MAIL_MODE: "brevo", BREVO_FROM: "hr@example.invalid", BREVO_API_KEY: "fixture",
  }
  assert.equal(validate(env), 10000)
  for (const invalid of [
    { BREVO_API_KEY: "" }, { BREVO_API_KEY: "   " }, { BREVO_FROM: "" },
    { BREVO_FROM: "hr@example.invalid,second@example.invalid" },
    { BREVO_ALLOWED_RECIPIENT: "" }, { BREVO_ALLOWED_RECIPIENT: "invalid" },
  ]) {
    assert.throws(() => validate({ ...env, ...invalid }), (error) => error.invalid.includes("Brevo configuration"))
  }
  assert.throws(() => validate({ ...env, MAIL_MODE: "unknown" }))
  assert.equal(require("../services/emailService").enabled(), false)
})

test("session cookies default to strict and cross-site mode requires secure production", () => {
  const cookie = require("../config/sessionCookie")
  const env = {
    NODE_ENV: "production", CLIENT_URL: "https://client.example.invalid",
    MONGO_URI: "mongodb://127.0.0.1/test", JWT_SECRET: "x".repeat(32),
  }
  assert.deepEqual(cookie(env), { httpOnly: true, secure: true, sameSite: "strict", path: "/" })
  const crossSite = { ...env, COOKIE_SAME_SITE: "none" }
  assert.equal(validate(crossSite), 5001)
  assert.deepEqual(cookie(crossSite), { ...cookie(env), sameSite: "none" })
  assert.throws(() => validate({ ...env, COOKIE_SAME_SITE: "unrecognized" }))
  assert.throws(() => validate({ ...crossSite, NODE_ENV: "development" }))
  assert.throws(() => validate({ ...crossSite, CLIENT_URL: "http://client.example.invalid" }))
})
