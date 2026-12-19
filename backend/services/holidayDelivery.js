const { createHmac, createHash } = require("node:crypto")
function destinations(env = process.env) {
  const names = []
  if (env.GOOGLE_CALENDAR_ID && env.GOOGLE_CALENDAR_TOKEN) names.push("Google Calendar")
  if (env.OUTLOOK_CALENDAR_ID && env.OUTLOOK_CALENDAR_TOKEN) names.push("Outlook")
  if (env.HOLIDAY_WEBHOOK_SECRET?.length >= 32 && URL.canParse(env.HOLIDAY_WEBHOOK_URL)) {
    const url = new URL(env.HOLIDAY_WEBHOOK_URL)
    if (url.protocol === "https:" && !url.username && !url.password && !url.hash) names.push("Webhooks")
  }
  return names
}
function build(target, row, env, now = Date.now()) {
  if (!destinations(env).includes(target) || row.kind !== "Company" || row.department || row.archived)
    throw new Error("Unavailable destination or holiday")
  const start = row.date
  const end = new Date(Date.parse(start) + 86400000).toISOString().slice(0, 10)
  const id = createHash("sha256")
    .update("vividnex-holiday/" + row._id)
    .digest("hex")
    .slice(0, 32)
  const headers = { "Content-Type": "application/json" }
  let url, payload
  if (target === "Google Calendar") {
    url =
      "https://www.googleapis.com/calendar/v3/calendars/" +
      encodeURIComponent(env.GOOGLE_CALENDAR_ID) +
      "/events?sendUpdates=none"
    headers.Authorization = "Bearer " + env.GOOGLE_CALENDAR_TOKEN
    payload = {
      id,
      summary: row.title,
      start: { date: start },
      end: { date: end },
      transparency: "transparent",
    }
  } else if (target === "Outlook") {
    url =
      "https://graph.microsoft.com/v1.0/me/calendars/" +
      encodeURIComponent(env.OUTLOOK_CALENDAR_ID) +
      "/events"
    headers.Authorization = "Bearer " + env.OUTLOOK_CALENDAR_TOKEN
    const midnight = (date) => ({ dateTime: date + "T00:00:00", timeZone: "India Standard Time" })
    payload = {
      subject: row.title,
      transactionId: id,
      isAllDay: true,
      showAs: "free",
      start: midnight(start),
      end: midnight(end),
    }
  } else {
    url = env.HOLIDAY_WEBHOOK_URL
    payload = { id, type: "holiday.created", date: start, title: row.title }
    headers["X-VividNex-Timestamp"] = String(now)
    headers["X-VividNex-Signature"] = createHmac("sha256", env.HOLIDAY_WEBHOOK_SECRET)
      .update(now + "." + JSON.stringify(payload))
      .digest("hex")
  }
  return { url, headers, body: JSON.stringify(payload) }
}
async function publish(target, row, env = process.env, transport = fetch) {
  const { url, headers, body } = build(target, row, env)
  if (transport === fetch && (env.NODE_ENV !== "production" || process.env.NODE_TEST_CONTEXT))
    throw Error("Disabled")
  let lastError
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await transport(url, {
        method: "POST",
        headers,
        body,
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      })
      if (response.ok) {
        if (target !== "Webhooks" && !(await response.json()).id) throw Error("Missing event confirmation")
        return
      }
      if (response.status >= 400 && response.status < 500) {
        const rejection = Error("Provider rejected request")
        rejection.status = response.status
        throw rejection
      }
      lastError = Error("Provider rejected request")
    } catch (error) {
      lastError = error
      if (/Provider rejected request/.test(error.message) &&
          (error.status >= 400 && error.status < 500)) break
    }
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, process.env.NODE_TEST_CONTEXT ? 0 : 100 * (attempt + 1)))
  }
  throw lastError || Error("Provider rejected request")
}
module.exports = { destinations, build, publish }
