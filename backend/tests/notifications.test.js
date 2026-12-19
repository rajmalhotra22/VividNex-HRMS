const test = require("node:test")
const assert = require("node:assert/strict")
const { Notice, Preferences } = require("../models/Notification")
const { notify, changes } = require("../services/notifications")
const User = require("../models/User")

test("a notice requires an active recipient, honours muting and signals only the first insert", async (t) => {
  let active = false,
    muted = ["Task"],
    writes = 0,
    signals = 0
  t.mock.method(User, "exists", async (filter) => active && filter.isActive)
  t.mock.method(Preferences, "findOne", () => ({ lean: () => ({ muted }) }))
  t.mock.method(Notice, "updateOne", async (filter) => {
    assert.deepEqual(filter, { recipient: "one", event: "Task/42" })
    return { upsertedCount: ++writes === 1 ? 1 : 0 }
  })
  changes.on("one", () => signals++)
  t.after(() => changes.removeAllListeners("one"))
  const send = () => notify("one", "Task", "42", "Update")
  await send()
  active = true
  await send()
  assert.equal(writes, 0)
  muted = []
  await send()
  await send()
  assert.equal(signals, 1)
})
test("preview uses a reserved recipient and escapes HTML", async () => {
  const result = await require("../services/mailPreview").preview("Training", "<unsafe>")
  const message = JSON.parse(result.message)
  assert.match(message.html, /&lt;unsafe&gt;/)
  assert.equal(message.to[0].address, "preview@example.invalid")
})
test("every category has its own preview heading and no external recipient", async () => {
  const { categories } = require("../models/Notification")
  const subjects = new Set()
  for (const category of categories) {
    const { message } = await require("../services/mailPreview").preview(category, "Synthetic update")
    const data = JSON.parse(message)
    assert.doesNotMatch(data.subject, /undefined/)
    assert.equal(data.to[0].address, "preview@example.invalid")
    subjects.add(data.subject)
  }
  assert.equal(subjects.size, categories.length)
})
test("account previews preserve links in both formats and reject unsafe actions", async () => {
  const { preview } = require("../services/mailPreview")
  const link = "https://example.invalid/account?a=1&b=2#synthetic"
  for (const category of ["Activation", "Reset"]) {
    const mail = JSON.parse((await preview(category, "Continue", link)).message)
    assert.ok(mail.text.endsWith(link))
    assert.ok(mail.html.includes(link.replace("&", "&amp;")))
  }
  for (const url of ["javascript:void(0)", "https://", "https://name:secret@example.invalid"]) {
    const mail = JSON.parse((await preview("Reset", "Continue", url)).message)
    assert.equal(mail.text, "Continue")
    assert.doesNotMatch(mail.html, /href=/)
  }
})

test("SMTP stays off in tests, requires credentials and forces TLS", () => {
  const smtp = require("../services/smtp")
  const env = {
    MAIL_MODE: "smtp",
    NODE_ENV: "production",
    CLIENT_URL: "https://example.invalid",
    SMTP_HOST: "smtp.example.invalid",
    SMTP_PORT: "587",
    SMTP_FROM: "hr@example.invalid",
    SMTP_USER: "fixture",
    SMTP_PASSWORD: "fixture",
  }
  assert.equal(smtp.enabled(), false)
  assert.equal(smtp.settings({ ...env, NODE_ENV: "development" }), null)
  assert.equal(smtp.settings(env).requireTLS, true)
  assert.equal(smtp.settings({ ...env, SMTP_PORT: "465" }).secure, true)
  assert.throws(() => smtp.settings({ ...env, SMTP_PASSWORD: "" }))
})
test("mail dispatch uses the database address and rejects unrelated links", async (t) => {
  const smtp = require("../services/emailService")
  const mail = require("../services/mailPreview")
  t.mock.method(smtp, "enabled", () => true)
  let received
  t.mock.method(smtp, "send", async (to, content) => {
    received = { to, content }
  })
  t.mock.method(User, "findOne", (filter) => ({
    select: () => ({
      lean: async () => (filter._id === "one" ? { email: "one@example.invalid" } : null),
    }),
  }))
  await mail.deliver("Task", "Check inbox", null, { _id: "two" })
  assert.equal(received, undefined)
  await mail.deliver("Task", "Check inbox", null, { _id: "one" })
  assert.equal(received.to, "one@example.invalid")
  await assert.rejects(mail.deliver("Reset", "Update", "https://other.invalid", { _id: "one" }))
})

test("Brevo ignores broad development SMTP overrides and limits test mail to one address", () => {
  const { recipientAllowed } = require("../services/brevo")
  const env = {
    NODE_ENV: "development",
    SMTP_LOCAL_TEST: "true",
    SMTP_ALLOW_ALL_RECIPIENTS: "true",
    SMTP_USER: "other@example.invalid",
    SMTP_TEST_RECIPIENT: "designated@example.invalid",
  }
  assert.equal(recipientAllowed("other@example.invalid", env), false)
  assert.equal(recipientAllowed("designated@example.invalid", env), true)
  env.BREVO_TEST_RECIPIENT = "qa@example.invalid"
  assert.equal(recipientAllowed("designated@example.invalid", env), false)
  assert.equal(recipientAllowed("QA@example.invalid", env), true)
  assert.equal(recipientAllowed("qa@example.invalid", { ...env, NODE_ENV: "test" }), false)
  assert.equal(recipientAllowed("other@example.invalid", { NODE_ENV: "production" }), true)
  const training = { NODE_ENV: "production", BREVO_ALLOWED_RECIPIENT: "qa@example.invalid" }
  assert.equal(recipientAllowed("QA@example.invalid", training), true)
  assert.equal(recipientAllowed("other@example.invalid", training), false)
  assert.equal(recipientAllowed("other@example.invalid", { ...training, BREVO_ALLOWED_RECIPIENT: "" }), false)
  assert.equal(recipientAllowed("a@example.invalid,b@example.invalid", { NODE_ENV: "production" }), false)
})

test("a preview is never a delivery confirmation or a live OTP", async (t) => {
  const mail = require("../services/mailPreview")
  const preview = t.mock.method(mail, "preview", async () => ({ message: "preview" }))
  const store = t.mock.method(User, "findOneAndUpdate", () => { throw Error("Unexpected OTP write") })
  const link = (process.env.CLIENT_URL || "http://localhost:5173") + "/activate#" + "a".repeat(64)
  assert.equal(await mail.activation(link), false)
  assert.equal(preview.mock.callCount(), 1)
  assert.equal(store.mock.callCount(), 0)
})

test("a rejected activation dispatch cannot turn an existing employee into a failed creation", async (t) => {
  const { addEmployee } = require("../controllers/employeeController")
  const employee = { _id: "one", employeeId: "VN001", name: "Synthetic", email: "new@example.invalid" }
  t.mock.method(User, "findOne", async () => null)
  t.mock.method(User, "exists", async () => false)
  t.mock.method(require("../models/Counter"), "findOneAndUpdate", async () => ({ sequence: 1 }))
  const create = t.mock.method(User, "create", async () => employee)
  t.mock.method(require("../services/mailPreview"), "activation", async () => { throw Error("Unavailable") })
  const res = {
    set() { return this },
    status(code) { this.code = code; return this },
    json(body) { this.body = body },
  }
  await addEmployee({ body: { ...employee, department: "Test", designation: "QA" } }, res)
  assert.equal(create.mock.callCount(), 1)
  assert.equal(res.code, 201)
  assert.equal(res.body.success, true)
  assert.equal(res.body.emailSent, false)
  assert.equal(res.body.employee.id, employee._id)
  assert.doesNotMatch(res.body.message, /email sent/i)
})
