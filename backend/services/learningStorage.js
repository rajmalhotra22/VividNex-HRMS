const fs = require("node:fs/promises")
const path = require("node:path")
const crypto = require("node:crypto")
const multer = require("multer")
const { FILE_EXTENSIONS } = require("../utils/learningRules")

const STORAGE_ROOT = path.resolve(
  process.env.LEARNING_STORAGE_DIR || path.join(__dirname, "..", "private-learning")
)

const MIME_TYPES = new Map([
  [".pdf", ["application/pdf"]],
  [".doc", ["application/msword", "application/octet-stream"]],
  [".docx", ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/octet-stream"]],
  [".txt", ["text/plain"]],
  [".png", ["image/png"]],
  [".jpg", ["image/jpeg"]],
  [".jpeg", ["image/jpeg"]],
  [".webp", ["image/webp"]],
  [".mp4", ["video/mp4"]],
  [".webm", ["video/webm"]]
])

function contentMatchesExtension(buffer, extension) {
  if (!Buffer.isBuffer(buffer)) return false
  if (extension === ".pdf") return buffer.subarray(0, 5).toString() === "%PDF-"
  if (extension === ".png") return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  if (extension === ".jpg" || extension === ".jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }
  if (extension === ".webp") {
    return buffer.subarray(0, 4).toString() === "RIFF" &&
      buffer.subarray(8, 12).toString() === "WEBP"
  }
  if (extension === ".mp4") return buffer.subarray(4, 8).toString() === "ftyp"
  if (extension === ".webm") return buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
  if (extension === ".doc") {
    return buffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))
  }
  if (extension === ".docx") {
    return buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))
  }
  if (extension === ".txt") return !buffer.includes(0)
  return false
}

const uploadLearningFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname || "").toLowerCase()
    const allowed = FILE_EXTENSIONS.includes(extension) ||
      [".webp", ".mp4", ".webm"].includes(extension)
    if (!allowed || !MIME_TYPES.get(extension)?.includes(file.mimetype)) {
      return callback(new Error("Unsupported learning file type"))
    }
    callback(null, true)
  }
}).single("file")

async function saveLearningFile(file) {
  if (!file?.buffer) throw new Error("A learning file is required")
  const extension = path.extname(file.originalname || "").toLowerCase()
  if (!MIME_TYPES.get(extension)?.includes(file.mimetype) ||
      !contentMatchesExtension(file.buffer, extension)) {
    const error = new Error("File contents do not match the selected learning file type")
    error.status = 400
    throw error
  }
  await fs.mkdir(STORAGE_ROOT, { recursive: true, mode: 0o700 })
  const key = `${crypto.randomBytes(24).toString("hex")}${extension}`
  const destination = path.join(STORAGE_ROOT, key)
  await fs.writeFile(destination, file.buffer, { flag: "wx", mode: 0o600 })
  return {
    key,
    name: path.basename(file.originalname).slice(0, 180),
    mimeType: file.mimetype,
    size: file.size
  }
}

function getLearningFilePath(key) {
  if (typeof key !== "string" || !/^[a-f0-9]{48}\.(pdf|doc|docx|txt|png|jpg|jpeg|webp|mp4|webm)$/.test(key)) {
    return null
  }
  const resolved = path.resolve(STORAGE_ROOT, key)
  return resolved.startsWith(`${STORAGE_ROOT}${path.sep}`) ? resolved : null
}

async function removeLearningFile(key) {
  const filePath = getLearningFilePath(key)
  if (filePath) await fs.rm(filePath, { force: true })
}

module.exports = {
  STORAGE_ROOT,
  uploadLearningFile,
  saveLearningFile,
  getLearningFilePath,
  removeLearningFile
}
