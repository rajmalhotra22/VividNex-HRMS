const { Schema, model, isObjectIdOrHexString } = require("mongoose")
const { protect, authorize } = require("../middleware/authMiddleware")
const { uploadDocumentVersion, getDocumentStorageProvider } = require("./documentStorage")
const User = require("../models/User")
const ref = { type: Schema.Types.ObjectId, ref: "User" }
const staff = (user) => ["Admin", "HR"].includes(user.role)
const hr = authorize("Admin", "HR")
function requireValue(ok, message = "Invalid request", status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status, publicMessage: message })
}
function text(value, max = 1000, min = 1) {
  requireValue(
    typeof value === "string" && value.trim().length >= min && value.trim().length <= max,
    `Enter ${min}–${max} characters`,
  )
  return value.trim()
}
function number(value, min = 0, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(value)
  requireValue(
    (typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value))) &&
      Number.isSafeInteger(n) &&
      n >= min &&
      n <= max,
    "Invalid whole number",
  )
  return n
}
function day(value) {
  requireValue(
    typeof value === "string" &&
      /^\d{4}-\d\d-\d\d$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().startsWith(value),
    "Invalid date",
  )
  return value
}
const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10)
const same = (a, b) => !!a && !!b && String(a) === String(b)
const router = () => require("express").Router().use(protect)
async function person(employeeId, filter = {}) {
  const user = await User.findOne({
    employeeId: text(employeeId, 60).toUpperCase(),
    isActive: true,
    isDeleted: { $ne: true },
    accountActivated: true,
    ...filter,
  }).select("name department employeeId role")
  requireValue(user, "Eligible employee ID required")
  return user
}
function define(name, fields, init) {
  const schema = new Schema(fields, { timestamps: true, optimisticConcurrency: true })
  init?.(schema)
  return model(name, schema)
}
const attachment = { key: String, originalName: String, mimeType: String, size: Number }
async function store(row, file) {
  const storage = getDocumentStorageProvider()
  if (file) row.file = await storage.save(file)
  try {
    await row.save()
  } catch (error) {
    if (file) await storage.remove(row.file.key)
    throw error
  }
}
function fileEndpoint(api, Model, scope) {
  api.get("/:id/file", async (req, res) => {
    requireValue(isObjectIdOrHexString(req.params.id))
    const row = await Model.findOne({ ...(await scope(req.user)), _id: req.params.id })
    requireValue(row?.file?.key, "Attachment unavailable", 404)
    res.set("Cache-Control", "private, no-store")
    res.download(getDocumentStorageProvider().resolve(row.file.key), row.file.originalName)
  })
}
function publicRow(row) {
  const result = row.toObject()
  result.file = row.file?.originalName
  return result
}
module.exports = {
  ref,
  staff,
  hr,
  requireValue,
  text,
  number,
  day,
  today,
  same,
  router,
  person,
  define,
  attachment,
  store,
  fileEndpoint,
  publicRow,
  upload: uploadDocumentVersion,
}
