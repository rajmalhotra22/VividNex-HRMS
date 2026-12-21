// Check the configuration reference and YAML only. Never load a configured environment file.
const fs = require("node:fs")
const assert = require("node:assert/strict")
const path = require("node:path")
const yaml = require("../frontend/node_modules/js-yaml")
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8")
const services = yaml.load(read("compose.yaml")).services
assert.equal(services.web.ports[0], "127.0.0.1:5173:8080")
assert.equal(services.api.ports, undefined)
assert.equal(services.web.depends_on.api.condition, "service_healthy")
const reference = read("docs/PROVIDERS.md").split("## Configuration reference")[1]
const [server, client] = reference.split("### Frontend")
assert.match(client, /^VITE_API_URL=/m)
const documented = new Set(server.split("\n").map(line => line.split("=")[0]))
for (const key of [
  "MAIL_MODE","BREVO_API_KEY","BREVO_FROM","SMTP_HOST","SSO_ENABLED","HOLIDAY_PUBLISH","AZURE_DOCUMENT_CONTAINER_SAS","DOCUSIGN_ENABLED","DIGILOCKER_ENABLED","AI_ENABLED",
  "LOGIN_CAPTCHA",
  "ATTENDANCE_IMPORT",
  "ACTIVITY_SIGNING_KEY",
  "NOTIFICATIONS_ENABLED",
]) {
  assert.ok(Object.hasOwn(services.api.environment, key))
  assert.ok(documented.has(key), key)
}
for (const name of ["backend", "frontend"])
  assert.ok(
    read(name + "/.dockerignore")
      .split("\n")
      .includes(".env"),
  )
const workflow = yaml.load(read(".github/workflows/validation.yml"))
assert.equal(workflow.permissions.contents, "read")
assert.ok(workflow.jobs.isolated.steps.some((s) => s.run === "node qa/isolated.js"))
console.log("PASS Compose, CI and documented configuration checks")
