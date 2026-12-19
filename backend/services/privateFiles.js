// Call only after the owning route has authorized the record and validated the upload.
const { randomBytes } = require("node:crypto")
const fs = require("node:fs/promises")
const path = require("node:path")
const { pipeline } = require("node:stream/promises")
const { buffer } = require("node:stream/consumers")
const mongoose = require("mongoose")

function bucket() {
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "hrmsPrivate" })
}

// Existing local keys have no prefix. Always read and clean up using the persisted key.
function privateFiles(scope, root, allowed, maxSize) {
  const prefix = "grid-" + scope + "-"
  function localPath(key) {
    return typeof key === "string" && allowed.test(key) ? path.join(root, key) : null
  }
  function remote(key) {
    return typeof key === "string" && key.startsWith(prefix) && allowed.test(key.slice(prefix.length))
  }
  function missing() {
    return Object.assign(Error("Private file unavailable"), { code: "ENOENT", status: 404 })
  }
  async function save(data, extension) {
    const name = randomBytes(24).toString("hex") + extension
    if (!allowed.test(name) || !data.length || data.length > maxSize) {
      throw Object.assign(Error("Invalid private file"), { status: 400 })
    }
    if (process.env.DOCUMENT_STORAGE_PROVIDER !== "gridfs") {
      await fs.mkdir(root, { recursive: true, mode: 0o700 })
      await fs.writeFile(localPath(name), data, { flag: "wx", mode: 0o600 })
      return name
    }
    const key = prefix + name
    const store = bucket()
    const upload = store.openUploadStreamWithId(key, key)
    try {
      await pipeline([data], upload)
    } catch (error) {
      await upload.abort().catch(() => {})
      throw error
    }
    return key
  }
  async function remove(key) {
    if (remote(key)) return bucket().delete(key)
    const file = localPath(key)
    if (file) await fs.rm(file, { force: true })
  }
  async function download(key) {
    if (!remote(key)) throw missing()
    const store = bucket()
    const item = await store.find({ _id: key }).next()
    if (!item || item.length < 1 || item.length > maxSize) throw missing()
    return { length: item.length, stream: store.openDownloadStream(key) }
  }
  async function read(key) {
    const file = localPath(key)
    if (file) return fs.readFile(file)
    const { stream } = await download(key)
    return buffer(stream)
  }
  async function send(res, key, filename) {
    const file = localPath(key)
    if (!res.hasHeader("Cache-Control")) res.set("Cache-Control", "private, no-store")
    if (file) return filename ? res.download(file, filename) : res.sendFile(file)
    const { stream, length } = await download(key)
    if (filename) res.attachment(filename)
    res.set("Content-Length", String(length))
    try {
      await pipeline(stream, res)
    } catch (error) {
      if (!res.destroyed) throw error
      if (error.code !== "ERR_STREAM_PREMATURE_CLOSE") console.error("Private file stream failed", error.name)
    }
  }
  return { localPath, save, read, send, remove }
}

module.exports = privateFiles
