const multer = require("multer")
const path = require("node:path")
const onboardingStorage = require("./onboardingStorage")

const MAX_FILES_PER_UPLOAD = 10
const MAX_FILE_SIZE = onboardingStorage.MAX_FILE_SIZE

const storageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES_PER_UPLOAD },
  fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname || "").toLowerCase()
    if (!onboardingStorage.MIME_TYPES.get(extension)?.includes(file.mimetype)) {
      const error = new Error("Unsupported document file type")
      error.status = 400
      return callback(error)
    }
    callback(null, true)
  }
})

const uploadDocumentFiles = storageUpload.array("files", MAX_FILES_PER_UPLOAD)
const uploadDocumentVersion = storageUpload.single("file")

const localProvider = {
  name: "private-local",
  save: onboardingStorage.saveOnboardingFile,
  resolve: onboardingStorage.getOnboardingFilePath,
  read: onboardingStorage.readOnboardingFile,
  send: onboardingStorage.sendOnboardingFile,
  remove: onboardingStorage.removeOnboardingFile
}

const providers = new Map([["local", localProvider], ["gridfs", { ...localProvider, name: "gridfs" }]])

// The library can move new versions to Azure without migrating older keys.
// Other attachments use the shared private file store (local or GridFS).
function getLibraryProvider(key) {
  const cloud = key === undefined ? process.env.DOCUMENT_STORAGE_PROVIDER === "azure" : key.startsWith("azure-")
  if (cloud) return require("./blobStorage").create(process.env.AZURE_DOCUMENT_CONTAINER_SAS)
  return getDocumentStorageProvider()
}
function getDocumentStorageProvider() {
  const name = process.env.DOCUMENT_STORAGE_PROVIDER || "local"
  const provider = providers.get(name === "azure" ? "local" : name)
  if (!provider) {
    throw new Error(`Document storage provider "${name}" is not configured`)
  }
  return provider
}

function registerDocumentStorageProvider(name, provider) {
  if (typeof name !== "string" || !/^[a-z][a-z0-9-]{0,40}$/.test(name) ||
      !provider || typeof provider.save !== "function" ||
      typeof provider.resolve !== "function" || typeof provider.remove !== "function") {
    throw new TypeError("A document storage provider requires a valid name and save, resolve, and remove methods")
  }
  providers.set(name, provider)
}

async function saveDocumentFiles(files) {
  const provider = getLibraryProvider()
  const saved = []
  try {
    for (const file of files || []) {
      saved.push(await provider.save(file))
    }
    return saved
  } catch (error) {
    await Promise.all(saved.map((item) => provider.remove(item.key)))
    throw error
  }
}

module.exports = {
  MAX_FILES_PER_UPLOAD,
  MAX_FILE_SIZE,
  getDocumentStorageProvider,
  getLibraryProvider,
  registerDocumentStorageProvider,
  saveDocumentFiles,
  uploadDocumentFiles,
  uploadDocumentVersion
}
