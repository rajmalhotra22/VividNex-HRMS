const test = require("node:test")
const assert = require("node:assert/strict")
const { escapeCalendar } = require("../routes/integrationsRoutes")
test("calendar event text cannot insert extra iCalendar fields", () => {
  assert.equal(escapeCalendar("Office, HR\r\nEND:VEVENT"), "Office\\, HR\\nEND:VEVENT")
})
