const path = require("node:path")
const multer = require("multer")

const STORAGE_ROOT = path.resolve(
  process.env.OFFBOARDING_STORAGE_DIR || path.join(__dirname, "..", "private-offboarding")
)
const MAX_FILE_SIZE = 10 * 1024 * 1024
const MIME_TYPES = new Map([
  [".pdf", "application/pdf"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"]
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
  return false
}

const files = require("./privateFiles")("exits", STORAGE_ROOT, /^[a-f0-9]{48}\.(pdf|png|jpg|jpeg)$/, MAX_FILE_SIZE)

const uploadExitFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname || "").toLowerCase()
    if (MIME_TYPES.get(extension) !== file.mimetype) {
      const error = new Error("Unsupported offboarding document type")
      error.status = 400
      return callback(error)
    }
    return callback(null, true)
  }
}).single("file")

async function saveExitFile(file) {
  if (!file?.buffer) {
    const error = new Error("Choose a PDF, PNG, or JPEG document to upload")
    error.status = 400
    throw error
  }
  const extension = path.extname(file.originalname || "").toLowerCase()
  if (file.size > MAX_FILE_SIZE ||
      MIME_TYPES.get(extension) !== file.mimetype ||
      !matchesFileSignature(file.buffer, extension)) {
    const error = new Error("Document content does not match an allowed file type")
    error.status = 400
    throw error
  }

  const storedName = await files.save(file.buffer, extension)
  return {
    storedName,
    originalName: path.basename(file.originalname).slice(0, 180),
    mimeType: file.mimetype,
    size: file.size
  }
}

module.exports = {
  MAX_FILE_SIZE,
  STORAGE_ROOT,
  getExitFilePath: files.localPath,
  readExitFile: files.read,
  sendExitFile: files.send,
  matchesFileSignature,
  removeExitFile: files.remove,
  saveExitFile,
  uploadExitFile
}
