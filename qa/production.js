// Run the real entry points with a fresh working directory and a synthetic environment.
// Neither the developer's .env nor shell credentials are inherited by either process.
const assert = require("node:assert/strict")
const { spawn, spawnSync } = require("node:child_process")
const { randomBytes } = require("node:crypto")
const { once } = require("node:events")
const net = require("node:net")
const path = require("node:path")
const { setTimeout: sleep } = require("node:timers/promises")

module.exports = async function production(uri, cwd) {
  assert.ok(/^mongodb:\/\/127\.0\.0\.1:\d+\/vn_bootstrap\?/.test(uri))
  const listener = net.createServer().listen(0, "127.0.0.1")
  await once(listener, "listening")
  const port = listener.address().port
  await new Promise((done) => listener.close(done))
  const base = "http://127.0.0.1:" + port
  const origin = "https://client.example.invalid"
  const env = {
    NODE_ENV: "production", MONGO_URI: uri, CLIENT_URL: origin,
    JWT_SECRET: randomBytes(32).toString("hex"), COOKIE_SAME_SITE: "none",
    ONBOARDING_BANK_ENCRYPTION_KEY: randomBytes(32).toString("hex"),
    NOTIFICATIONS_ENABLED: "false", MAIL_MODE: "preview", PORT: String(port),
    BIND_HOST: "127.0.0.1", ONBOARDING_STORAGE_DIR: cwd,
    OFFBOARDING_STORAGE_DIR: cwd, LEARNING_STORAGE_DIR: cwd,
  }
  const admin = {
    ADMIN_EMAIL: "bootstrap@example.invalid", ADMIN_NAME: "QA Bootstrap",
    ADMIN_PASSWORD: randomBytes(20).toString("hex"),
  }
  const entry = (file) => path.resolve(__dirname, "../backend", file)
  for (const expected of ["Admin created", "Admin already exists"]) {
    const run = spawnSync(process.execPath, [entry("scripts/createAdmin.js")], {
      env: { ...env, ...admin }, cwd, encoding: "utf8", timeout: 30000,
    })
    assert.ok(run.status === 0 && run.stdout.includes(expected))
    assert.ok(!run.stdout.includes(admin.ADMIN_PASSWORD) && !run.stderr.includes(admin.ADMIN_PASSWORD))
  }

  const server = spawn(process.execPath, [entry("server.js")], { env, cwd, stdio: ["ignore", "pipe", "pipe"] })
  let output = ""
  server.stdout.on("data", (chunk) => { output += chunk })
  server.stderr.on("data", (chunk) => { output += chunk })
  const closed = once(server, "close")
  try {
    for (let i = 0; i < 300 && !output.includes('"listening"') && server.exitCode === null; i++) await sleep(100)
    assert.ok(output.includes('"listening"'), "Production entry point did not start")
    assert.equal((await fetch(base + "/health")).status, 200)
    assert.equal((await fetch(base + "/ready")).status, 200)
    const login = base + "/api/auth/login"
    const preflight = await fetch(login, {
      method: "OPTIONS",
      headers: { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "Content-Type" },
    })
    assert.equal(preflight.status, 204)
    assert.equal(preflight.headers.get("access-control-allow-origin"), origin)
    assert.equal(preflight.headers.get("access-control-allow-credentials"), "true")
    for (const headers of [{}, { Origin: "https://other.example.invalid" }])
      assert.equal((await fetch(login, { method: "POST", headers })).status, 403)
    const response = await fetch(login, {
      method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId: admin.ADMIN_EMAIL, password: admin.ADMIN_PASSWORD }),
    })
    assert.equal(response.status, 200)
    const header = response.headers.get("set-cookie")
    assert.ok(header.includes("HttpOnly") && header.includes("Secure") && header.includes("SameSite=None"))
    const cookie = header.split(";")[0]
    const headers = { Origin: origin, cookie }
    const me = base + "/api/auth/me"
    assert.equal((await (await fetch(me, { headers })).json()).user.role, "Admin")
    assert.equal((await fetch(me, { headers: { ...headers, cookie: "token=invalid" } })).status, 401)
    const logout = await fetch(base + "/api/auth/logout", { method: "POST", headers })
    assert.ok(logout.ok && logout.headers.get("set-cookie").includes("SameSite=None"))
    assert.equal((await fetch(me, { headers })).status, 401)
    assert.ok([cookie.slice(6), env.JWT_SECRET, admin.ADMIN_PASSWORD].every((secret) => !output.includes(secret)))
  } finally {
    if (server.exitCode === null) server.kill("SIGTERM")
    await closed
  }
  assert.ok(server.exitCode === 0 && output.includes('"stopped"'))
  console.log("PASS production startup, admin bootstrap twice, PORT, health, CORS, cookie flags, session rejection, logout, shutdown")
}
