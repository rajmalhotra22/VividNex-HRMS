const { createHmac, timingSafeEqual } = require("node:crypto")
const { define, ref } = require("../services/workspace")
const Activity = define(
  "Activity",
  {
    actor: ref,
    method: String,
    module: String,
    route: String,
    status: Number,
    exportFormat: String,
    signature: { type: String, select: false },
  },
  (schema) => {
    schema.index({ actor: 1, createdAt: -1 })
    schema.index({ module: 1, createdAt: -1 })
  },
)
function entry(req, res) {
  // Never record raw URLs, query values, uploaded content, IP, headers or request bodies.
  const route = req.route?.path
  if (typeof route !== "string") return null
  const module = req.originalUrl.match(/^\/api\/(?:v1\/)?([a-zA-Z]+)(?:[/?]|$)/)?.[1]
  if (!module) return null
  if (module === "engagement" && (route === "/:id/respond" || (route === "/" && req.method === "POST")))
    return null
  if (module === "performance" && route.includes("feedback")) return null
  return {
    actor: req.user?._id || res.locals?.actor,
    module,
    route,
    method: req.method,
    status: res.statusCode,
    ...(res.locals?.exportFormat && { exportFormat: res.locals.exportFormat }),
  }
}
function signature(row, key) {
  const data = [
    String(row._id),
    row.actor ? String(row.actor) : null,
    row.method,
    row.module,
    row.route,
    row.status,
    +row.createdAt,
  ]
  if (row.exportFormat) data.push(row.exportFormat)
  return createHmac("sha256", key).update(JSON.stringify(data)).digest("hex")
}
function verify(row, key = process.env.ACTIVITY_SIGNING_KEY) {
  if (!row.signature) return "Unsigned"
  if (!key) return "Key unavailable"
  if (!/^[a-f0-9]{64}$/.test(row.signature)) return "Mismatch"
  return timingSafeEqual(Buffer.from(row.signature, "hex"), Buffer.from(signature(row, key), "hex"))
    ? "Verified"
    : "Mismatch"
}
const pending = new Set()
async function flushActivity() {
  await Promise.all([...pending])
}
function activity(req, res, next) {
  res.set("Cache-Control", "private, no-store")
  res.once("finish", () => {
    const data = entry(req, res)
    if (!data) return
    const record = new Activity({ ...data, createdAt: new Date() })
    if (process.env.ACTIVITY_SIGNING_KEY)
      record.signature = signature(record, process.env.ACTIVITY_SIGNING_KEY)
    const write = record
      .save()
      .catch((error) => console.error("Activity log unavailable", error.name))
      .finally(() => pending.delete(write))
    pending.add(write)
  })
  next()
}
module.exports = { Activity, activity, entry, flushActivity, signature, verify }
