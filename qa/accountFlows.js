const assert = require("node:assert/strict")
const { randomBytes, createHash } = require("node:crypto")
const { setTimeout: pause } = require("node:timers/promises")

// Run only inside the disposable server. Exercise the real adapter, intercepting HTTPS
// before enabling it. Never forward non-loopback traffic or log payloads on failure.
async function withMailbox(origin, exercise) {
  assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
  const original = global.fetch
  const config = {
    NODE_ENV: "production",
    MAIL_MODE: "brevo",
    BREVO_API_KEY: randomBytes(32).toString("hex"),
    BREVO_FROM: "qa@example.invalid",
  }
  const previous = { ...process.env }
  const box = { messages: [], status: 201, accepted: true }
  global.fetch = async (url, options) => {
    if (String(url).startsWith(origin + "/")) return original(url, { ...options, redirect: "error" })
    assert.ok(url === "https://api.brevo.com/v3/smtp/email")
    assert.ok(options.method === "POST" && options.redirect === "error")
    assert.ok(options.headers["api-key"] === config.BREVO_API_KEY)
    const payload = JSON.parse(options.body)
    assert.ok(payload.to.length === 1 && payload.to[0].email.endsWith("@example.invalid"))
    assert.ok(payload.sender.email === config.BREVO_FROM && payload.textContent && payload.htmlContent)
    box.messages.push(payload)
    return Response.json(box.accepted ? { messageId: "synthetic" } : {}, { status: box.status })
  }
  try {
    Object.assign(process.env, config)
    await exercise(box)
  } finally {
    for (const key of Object.keys(config)) {
      if (previous[key] === undefined) delete process.env[key]
      else process.env[key] = previous[key]
    }
    global.fetch = original
  }
}
function code(message, link, email) {
  assert.ok(message?.to[0].email === email)
  const otp = message.textContent.match(/activation OTP is: (\d{6})\b/)?.[1]
  assert.ok(otp && message.htmlContent.includes(otp))
  assert.ok(message.textContent.includes(link) && message.htmlContent.includes(link))
  return otp
}
const fragment = (record) => new URL(record.activationLink).hash.slice(1)
const digest = (value) => createHash("sha256").update(value).digest("hex")

async function accountFlows({ backend, origin, request, accounts, password }) {
  const User = backend("./models/User")
  const details = { name: "QA pending", department: "QA Team", designation: "Tester", email: "x@example.invalid" }
  await request("M", "employees", details, 403)
  await request("H", "employees", { ...details, email: "x,y@example.invalid" }, 400)
  const preview = await request("A", "employees", details, 201)
  assert.equal(preview.emailSent, false)
  assert.doesNotMatch(preview.message, /email sent/i)
  const regen = "account/regenerate/" + preview.employee.id
  await request("E", regen, {}, 403)
  const oldLink = await request("A", regen, {})
  assert.equal(oldLink.emailSent, false)
  const unavailable = await request(null, "account/resend-otp", { token: fragment(oldLink) }, 503)
  assert.equal(unavailable.emailSent, false)
  assert.match((await request(null, "auth/forgot", { email: details.email }, 202)).message, /preview/)
  const dept = { name: "QA Delivery" }
  await request("E", "departments", dept, 403)
  await request("H", "departments", dept, 201)
  await request("A", "departments", { name: dept.name.toLowerCase() }, 409)
  assert.ok((await request("M", "departments")).departments.every((row) => row.name === "QA Team"))

  await withMailbox(origin, async (box) => {
    const { messages } = box
    const start = Date.now()
    const fresh = await request("H", regen, {})
    assert.equal(fresh.emailSent, true)
    const firstOtp = code(messages.at(-1), fresh.activationLink, details.email)
    const filter = { _id: preview.employee.id }
    const pending = await User.findOne(filter).select(
      "+activationToken +activationExpires +activationOtpHash +activationOtpExpires +activationOtpSentAt"
    )
    assert.ok(!pending.isActive && !pending.accountActivated)
    assert.ok(pending.activationToken === digest(fragment(fresh)))
    assert.ok(+pending.activationExpires >= start + 86400000 && +pending.activationExpires <= Date.now() + 86400000)
    assert.equal(pending.activationOtpExpires - pending.activationOtpSentAt, 300000)
    assert.ok(await backend("bcryptjs").compare(firstOtp, pending.activationOtpHash))
    const activate = (record, otp, status) => request(null, "account/activate", {
      token: fragment(record), otp, password, confirmPassword: password,
    }, status)
    await activate(oldLink, firstOtp, 400)
    await activate(fresh, undefined, 400)
    const resend = (status) => request(null, "account/resend-otp", { token: fragment(fresh) }, status)
    const wait = await resend(429)
    assert.ok(wait.retryAfter > 0 && wait.retryAfter <= 60)
    assert.equal(messages.length, 1)
    const wrong = firstOtp === "000000" ? "000001" : "000000"
    for (let left = 4; left >= 0; left--) {
      assert.equal((await activate(fresh, wrong, 400)).attemptsRemaining, left)
    }
    await activate(fresh, firstOtp, 429)
    await User.updateOne(filter, { activationOtpExpires: new Date(0), activationOtpSentAt: new Date(0) })
    assert.match((await activate(fresh, firstOtp, 400)).message, /OTP expired/)
    const resent = await resend(200)
    assert.ok(resent.emailSent && resent.resendAfter === 60 && resent.expiresIn === 300)
    const nextOtp = code(messages.at(-1), fresh.activationLink, details.email)
    assert.equal(messages.length, 2)
    await activate(fresh, nextOtp, 200)
    await activate(fresh, nextOtp, 400)
    const active = await User.collection.findOne({ _id: pending._id })
    assert.ok(active.isActive && active.accountActivated && !Object.keys(active).some(k => k.startsWith("activation")))
    await request("X", "auth/login", { employeeId: details.email, password })
    const me = (await request("X", "auth/me")).user
    assert.equal(me.role, "Employee")
    assert.ok(!Object.keys(me).some((key) => /salary|password|otp|token|session|mfa/i.test(key)))
    await request("X", "notifications/preferences", { muted: [], emailDelivery: true }, 204, "PUT")
    assert.equal((await request("X", "notifications")).prefs.emailDelivery, true)
    assert.match((await request("A", "integrations")).email, /Brevo/)
    await backend("./services/notifications").notify(pending._id, "Task", "qa-mail", "Synthetic alert")
    assert.equal(messages.length, 3)
    assert.ok(messages.at(-1).to[0].email === details.email)

    const unknown = await request(null, "auth/forgot", { email: "unknown@example.invalid" }, 202)
    const known = await request(null, "auth/forgot", { email: details.email }, 202)
    assert.deepEqual(unknown, known)
    for (let n = 0; messages.length < 4 && n < 100; n++) await pause(20)
    assert.equal(messages.length, 4)
    const resetMail = messages.at(-1)
    const token = resetMail.textContent.match(/forgot-password#([a-f0-9]{64})/)?.[1]
    assert.ok(token && resetMail.to[0].email === details.email && resetMail.htmlContent.includes(token))
    const replacement = randomBytes(20).toString("hex")
    const reset = { token, password: replacement, confirmation: replacement }
    await request(null, "auth/reset", reset, 200)
    await request(null, "auth/reset", reset, 400)
    await request("X", "auth/me", undefined, 401)
    await request("X", "auth/login", { employeeId: details.email, password: replacement }, 200)
    console.log("PASS department roles, previews, mocked Brevo, link regeneration, OTP cooldown, expiry, attempts, replay, login, alerts and reset")

    const create = async (email) => request("H", "employees", { ...details, email, role: "Admin" }, 201)
    const good = await create("new@example.invalid")
    assert.equal(good.emailSent, true)
    code(messages.at(-1), good.activationLink, good.employee.email)
    const record = await User.findById(good.employee.id)
    assert.ok(record.role === "Employee" && !record.accountActivated && !record.isActive)
    await request("A", "employees", { ...details, email: "NEW@example.invalid" }, 409)
    assert.equal(messages.length, 5)
    await request("A", "employees/" + record._id, { ...details, email: "changed@example.invalid" }, 200, "PUT")
    await request(null, "account/resend-otp", { token: fragment(good) }, 400)
    box.status = 503
    const failed = await create("failure@example.invalid")
    assert.ok(failed.success && failed.emailSent === false)
    assert.equal(await User.countDocuments({ email: failed.employee.email }), 1)
    await User.updateOne({ _id: failed.employee.id }, { activationExpires: new Date(0) })
    await request(null, "account/resend-otp", { token: fragment(failed) }, 400)
    await request(null, "account/resend-otp", { token: fragment(failed) }, 429)
    box.status = 201
    box.accepted = false
    assert.equal((await create("unconfirmed@example.invalid")).emailSent, false)
    box.accepted = true
    console.log("PASS automatic invitations, duplicate prevention, changed mailbox, expired link, provider failure and missing acceptance ID")
    await request(null, "auth/forgot", { email: "unknown@example.invalid" }, 202)
    await request(null, "auth/forgot", { email: "unknown@example.invalid" }, 429)
    await conversions({ backend, request, accounts, box })
  })
}

async function conversions({ backend, request, accounts, box }) {
  const User = backend("./models/User")
  const Application = backend("./models/RecruitmentApplication")
  const Offer = backend("./models/RecruitmentOffer")
  const department = (await backend("./models/Department").findOne({ name: "QA Team" }))._id
  const common = { department, createdBy: accounts.H._id }
  const job = await backend("./models/JobOpening").create({
    ...common, jobId: "QA-JOB", title: "QA", hiringManager: accounts.M._id, description: "QA",
    employmentType: "Internship", location: "QA", applicationDeadline: new Date(Date.now() + 86400000),
  })
  for (const name of ["retry", "failure", "browser"]) {
    const email = "hire-" + name + "@example.invalid"
    const candidate = await backend("./models/Candidate").create({
      candidateId: "QA-" + name, name: "Test " + name, email, phone: "0000000000", createdBy: accounts.H._id,
    })
    const application = await Application.create({ candidate, job, status: "Offer Released" })
    const offer = await Offer.create({
      ...common, application, designation: "QA", joiningDate: new Date(), salary: 1,
      reportingManager: accounts.M._id, expiresAt: new Date(Date.now() + 86400000), status: "Accepted",
      approvalStatus: "Approved", managerApproval: "Approved",
    })
    if (name === "browser") continue
    const url = "recruitment/offers/" + offer._id + "/convert"
    const confirm = { confirm: true }
    await request("M", url, confirm, 403)
    await request("H", url, {}, 400)
    const start = box.messages.length
    const retry = name === "retry"
    box.status = retry ? 201 : 503
    const original = Application.updateOne
    let attempts = 0
    Application.updateOne = async function (...args) {
      const result = await original.apply(this, args)
      attempts++
      if (retry && attempts === 1) {
        // Abort after the account and both workflow writes, before commit.
        const error = new (backend("mongoose").mongo.MongoServerError)({ message: "Synthetic retry", code: 112 })
        error.addErrorLabel("TransientTransactionError")
        throw error
      }
      return result
    }
    let result
    try {
      result = await request("H", url, confirm, 201)
    } finally {
      Application.updateOne = original
    }
    assert.equal(attempts, retry ? 2 : 1)
    assert.equal(result.emailSent, retry)
    assert.ok(result.success && result.employee.accountActivated === false)
    await request("A", url, confirm, 409)
    assert.equal(box.messages.length, start + 1)
    code(box.messages.at(-1), result.activationLink, email)
    assert.equal(await User.countDocuments({ email }), 1)
    const employee = await User.findOne({ email }).select("+activationToken")
    assert.ok(employee.activationToken === digest(fragment(result)) && employee.employmentType === "Intern")
    assert.equal((await Offer.findById(offer._id)).status, "Converted")
    assert.equal((await Application.findById(application._id)).status, "Hired")
  }
  console.log("PASS internship conversion, transaction retry, duplicate denial, one account and one dispatch, failed delivery after commit")
}
async function browserEmployee(page, origin, backend) {
  const email = "browser@example.invalid"
  const form = page.getByRole("dialog", { name: "Employee form" })
  await page.getByRole("button", { name: "Add Employee", exact: true }).click()
  await form.locator('[name="name"]').fill("Browser Employee")
  await form.locator('[name="email"]').fill(email)
  await form.locator('[name="department"]').selectOption("QA Delivery")
  await form.locator('[name="designation"]').fill("QA")
  await form.locator('[name="joiningDate"]').fill("2026-12-01")
  await form.getByRole("button", { name: "Add Employee" }).click()
  await page.getByText("Email Delivery Not Confirmed", { exact: true }).waitFor()
  assert.equal(await page.getByText("Activation Email Sent", { exact: true }).count(), 0)
  await page.getByLabel("Close activation details").click()

  const tab = await page.context().newPage()
  tab.setDefaultTimeout(7000)
  const password = randomBytes(18).toString("hex")
  try {
    await withMailbox(origin, async ({ messages }) => {
      page.once("dialog", (dialog) => dialog.accept())
      await page.getByLabel("Regenerate activation for Browser Employee").click()
      await page.getByText("Activation Email Sent", { exact: true }).waitFor()
      const link = await page.getByLabel("Activation link", { exact: true }).inputValue()
      assert.ok(link.startsWith(origin + "/activate#"))
      const otp = code(messages.at(-1), link, email)
      await page.getByLabel("Close activation details").click()
      await tab.goto(link)
      await tab.locator("#activationOtp").fill(otp)
      await tab.locator("#newPassword").fill(password)
      await tab.locator("#confirmPassword").fill(password)
      await tab.locator('button[type="submit"]').click()
      await tab.getByRole("heading", { name: "Account Activated!" }).waitFor()
      assert.ok(!new URL(tab.url()).hash)
      await tab.goto(origin + "/forgot-password")
      await tab.locator('[name="email"]').fill(email)
      await tab.getByRole("button", { name: "Request reset" }).click()
      await tab.getByText(/check your email for a reset link/i).waitFor()
      for (let n = 0; messages.length < 2 && n < 100; n++) await pause(20)
      const linkToReset = messages.at(-1).textContent.split("\n").at(-1).split(" ").at(-1)
      assert.ok(linkToReset.startsWith(origin + "/forgot-password#"))
      await tab.goto("about:blank")
      await tab.goto(linkToReset)
      await tab.locator('[name="password"]').fill(password + "A")
      await tab.locator('[name="confirmation"]').fill(password + "A")
      assert.ok(!new URL(tab.url()).hash)
      const resetting = tab.waitForResponse((res) => res.url() === origin + "/api/auth/reset")
      await tab.getByRole("button", { name: "Reset password" }).click()
      assert.equal((await resetting).status(), 200)
      await tab.getByText(/Password updated/).waitFor()
    })
    // Use an independent context so employee login cannot overwrite the admin session.
    const context = await page.context().browser().newContext()
    try {
      await context.route("**/*", (r) => r.request().url().startsWith(origin + "/") ? r.continue() : r.abort())
      const login = await context.newPage()
      login.setDefaultTimeout(7000)
      process.env.LOGIN_CAPTCHA = "true"
      const challenge = login.waitForResponse((res) => res.url() === origin + "/api/auth/challenge" && res.ok())
      await login.goto(origin + "/")
      const { id } = await (await challenge).json()
      const { Challenge, digest } = backend("./services/loginChallenge")
      const answer = randomBytes(3).toString("hex").toUpperCase()
      await Challenge.updateOne({ _id: id }, { digest: digest(id, answer) })
      await login.getByAltText("Six character security code").waitFor()
      await login.locator("#captcha").fill(answer)
      await login.locator("#employeeId").fill(email)
      await login.locator("#password").fill(password + "A")
      await login.locator('button[type="submit"]').click()
      await login.locator('nav[aria-label="Modules"]').waitFor({ state: "attached" })
      await login.reload()
      await login.locator('nav[aria-label="Modules"]').waitFor({ state: "attached" })
      assert.equal(await login.getByRole("button", { name: "Employees", exact: true }).count(), 0)
    } finally {
      process.env.LOGIN_CAPTCHA = "false"
      await context.close()
    }
    console.log("PASS Chrome employee creation, preview warning, regeneration, OTP, forgot/reset, login and dashboard refresh")
  } finally {
    await tab.close()
  }
}

async function browserRecruitment(page) {
  await page.getByRole("button", { name: "Offers", exact: true }).click()
  await page.getByRole("button", { name: "Convert to employee" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Continue" }).click()
  const result = page.getByRole("dialog", { name: "Employee account created" })
  await result.getByText("Email Delivery Not Confirmed", { exact: true }).waitFor()
  assert.equal(await result.getByText("Activation Email Sent", { exact: true }).count(), 0)
  await result.getByRole("button", { name: "Done" }).click()
  console.log("PASS Chrome offer conversion and preview warning")
}
module.exports = { accountFlows, browserEmployee, browserRecruitment }
