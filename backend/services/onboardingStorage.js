const crypto = require("node:crypto")
const fs = require("node:fs/promises")
const path = require("node:path")
const multer = require("multer")

const STORAGE_ROOT = path.resolve(
  process.env.ONBOARDING_STORAGE_DIR || path.join(__dirname, "..", "private-onboarding")
)
const MAX_FILE_SIZE = 15 * 1024 * 1024

const MIME_TYPES = new Map([
  [".pdf", ["application/pdf"]],
  [".doc", ["application/msword", "application/octet-stream"]],
  [".docx", ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/octet-stream"]],
  [".png", ["image/png"]],
  [".jpg", ["image/jpeg"]],
  [".jpeg", ["image/jpeg"]],
  [".webp", ["image/webp"]]
])

function matchesFileSignature(buffer, extension) {
  if (!Buffer.isBuffer(buffer)) return false
  if (extension === ".pdf") return buffer.subarray(0, 5).toString() === "%PDF-"
  if (extension === ".png") {
    return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  }
  if ([".jpg", ".jpeg"].includes(extension)) {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }
  if (extension === ".webp") {
    return buffer.subarray(0, 4).toString() === "RIFF" &&
      buffer.subarray(8, 12).toString() === "WEBP"
  }
  if (extension === ".doc") {
    return buffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))
  }
  if (extension === ".docx") {
    return buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))
  }
  return false
}

const uploadOnboardingFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname || "").toLowerCase()
    if (!MIME_TYPES.get(extension)?.includes(file.mimetype)) {
      const error = new Error("Unsupported onboarding document type")
      error.status = 400
      return callback(error)
    }
    callback(null, true)
  }
}).single("file")

async function saveOnboardingFile(file) {
  if (!file?.buffer) {
    const error = new Error("Choose a document to upload")
    error.status = 400
    throw error
  }
  const extension = path.extname(file.originalname || "").toLowerCase()
  if (file.size > MAX_FILE_SIZE ||
      !MIME_TYPES.get(extension)?.includes(file.mimetype) ||
      !matchesFileSignature(file.buffer, extension)) {
    const error = new Error("Document content does not match an allowed file type")
    error.status = 400
    throw error
  }

  await fs.mkdir(STORAGE_ROOT, { recursive: true, mode: 0o700 })
  const key = `${crypto.randomBytes(24).toString("hex")}${extension}`
  await fs.writeFile(path.join(STORAGE_ROOT, key), file.buffer, { flag: "wx", mode: 0o600 })
  return {
    key,
    originalName: path.basename(file.originalname).slice(0, 180),
    mimeType: file.mimetype,
    size: file.size
  }
}

function getOnboardingFilePath(key) {
  if (typeof key !== "string" ||
      !/^[a-f0-9]{48}\.(pdf|doc|docx|png|jpg|jpeg|webp)$/.test(key)) return null
  const resolved = path.resolve(STORAGE_ROOT, key)
  return resolved.startsWith(`${STORAGE_ROOT}${path.sep}`) ? resolved : null
}

async function removeOnboardingFile(key) {
  const resolved = getOnboardingFilePath(key)
  if (resolved) await fs.rm(resolved, { force: true })
}

module.exports = {
  MIME_TYPES,
  MAX_FILE_SIZE,
  STORAGE_ROOT,
  getOnboardingFilePath,
  matchesFileSignature,
  removeOnboardingFile,
  saveOnboardingFile,
  uploadOnboardingFile
}
