const { router } = require("../services/workspace")
const { authorize } = require("../middleware/authMiddleware")
const { Holiday } = require("../models/Holiday")
const { define, ref, requireValue, today } = require("../services/workspace")
const delivery = require("../services/holidayDelivery")
const Receipt = define("HolidayDelivery", {
  key: { type: String, unique: true },
  actor: ref,
  status: String,
  destination: String,
  holiday: ref,
})
const enabled = () =>
  process.env.NODE_ENV === "production" && process.env.HOLIDAY_PUBLISH === "true"
    ? delivery.destinations()
    : []
const api = router()
const partners = require("../services/documentPartners")
const limiter = require("express-rate-limit").rateLimit({ limit: 12, windowMs: 60000 })
api.get("/personal", (req, res) => res.json({ locker: partners.available().locker }))
api.post("/locker/start", limiter, partners.start)
api.post("/locker/finish", limiter, partners.finish)
api.post("/signature", authorize("Admin"), limiter, async (req, res) => {
  res.set("Cache-Control", "no-store").json(await partners.status(req.body.envelope))
})
const providers = [
  "Google Calendar",
  "Outlook",
  "Workspace SSO",
  "Entra SSO",
  "Payroll ERP",
  "E-signature",
  "DigiLocker",
  "Biometric attendance",
  "Object storage",
  "Webhooks",
]
api.get("/", authorize("Admin"), async (req, res) => {
  const available = enabled()
  const holidays = available.length
    ? await Holiday.find({ kind: "Company", archived: false, department: "", date: { $gte: today() } })
        .select("title date")
        .sort({ date: 1 })
        .limit(100)
        .lean()
    : []
  res.json({
    signature: partners.available().signature,
    holidays,
    available,
    providers: providers.map((name) => ({
      name,
      status:
        name === "DigiLocker" && partners.available().locker
          ? "Issued list configured · unverified"
          : name === "E-signature" && partners.available().signature
            ? "DocuSign status configured · unverified"
            : name === "Payroll ERP"
              ? "Local journal export only"
              : require("../services/sso")
                    .list()
                    .some((key) => name === (key === "GOOGLE" ? "Workspace SSO" : "Entra SSO"))
                ? "Configured · sign-in unverified"
                : available.includes(name)
                  ? "Configured · publish only"
                  : name === "Object storage" && process.env.DOCUMENT_STORAGE_PROVIDER === "azure"
                    ? "Azure document library configured · unverified"
                    : name === "Biometric attendance" && process.env.ATTENDANCE_IMPORT === "true"
                      ? "Paired file import enabled"
                      : "Configuration Required",
      connected: false,
    })),
    email: require("../services/emailService").enabled()
      ? (process.env.MAIL_MODE === "brevo" ? "Brevo" : "SMTP") + " configured · delivery unverified"
      : "Preview only",
  })
})
api.post("/holidays", authorize("Admin"), async (req, res) => {
  const { destination, holiday, date, title, confirm } = req.body
  requireValue(
    confirm === true &&
      enabled().includes(destination) &&
      require("mongoose").isObjectIdOrHexString(holiday),
  )
  const row = await Holiday.findOne({
    _id: holiday,
    kind: "Company",
    archived: false,
    department: "",
    date: { $gte: today() },
  })
  requireValue(
    row && row.date === date && row.title === title,
    "Holiday changed. Refresh before publishing.",
    409,
  )
  let receipt
  try {
    receipt = await Receipt.create({
      key: holiday + "/" + destination,
      actor: req.user._id,
      holiday,
      destination,
      status: "Pending",
    })
  } catch (error) {
    if (error.code !== 11000) throw error
    return res
      .status(409)
      .json({ message: "Already attempted. Verify the destination before any further action." })
  }
  try {
    await delivery.publish(destination, row)
    receipt.status = "Accepted"
  } catch {
    receipt.status = "Unconfirmed"
  }
  await receipt.save()
  if (receipt.status !== "Accepted")
    return res.status(502).json({ message: "Delivery unconfirmed. Check the destination." })
  res.sendStatus(204)
})
// Offline calendar interchange avoids transmitting any account data to external APIs.
function escapeCalendar(value) {
  return value
    .replaceAll("\\", "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;")
}
api.get("/calendar.ics", async (req, res) => {
  const entries = Holiday.find({
    department: { $in: ["", req.user.department] },
    archived: false,
    ...require("../models/Holiday").eligibility(req.user.employeeId),
  })
    .sort({ date: 1 })
    .select("date title")
    .lean()
    .cursor()
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z"
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//VividNex//HRMS//EN"]
  for await (const row of entries)
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + row._id + "@vividnex",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + row.date.replaceAll("-", ""),
      "SUMMARY:" + escapeCalendar(row.title),
      "END:VEVENT",
    )
  lines.push("END:VCALENDAR", "")
  res.attachment("vividnex.ics").type("text/calendar").send(lines.join("\r\n"))
})
module.exports = api
module.exports.escapeCalendar = escapeCalendar
