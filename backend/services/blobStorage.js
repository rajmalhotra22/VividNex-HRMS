const { randomBytes } = require("node:crypto")
const path = require("node:path")
const { MAX_FILE_SIZE, MIME_TYPES, matchesFileSignature } = require("./onboardingStorage")
function container(value) {
  if (!URL.canParse(value)) throw Error("Blob configuration required")
  const url = new URL(value)
  if (
    !/^https:\/\/[a-z0-9]{3,24}\.blob\.core\.windows\.net$/.test(url.origin) ||
    url.username ||
    url.password ||
    url.hash ||
    !/^\/[a-z0-9-]{3,63}$/.test(url.pathname) ||
    !url.searchParams.get("sig") ||
    url.searchParams.get("sr") !== "c"
  )
    throw Error("Invalid private container")
  return url
}
function create(value, transport = fetch) {
  const base = container(value)
  async function request(key, method, body) {
    if (!/^azure-[a-f0-9]{48}\.(pdf|docx?|png|jpe?g|webp)$/.test(key)) throw Error("Invalid blob key")
    const url = new URL(base)
    url.pathname += "/" + key
    const headers = { "x-ms-version": "2023-11-03" }
    if (method === "PUT")
      Object.assign(headers, {
        "x-ms-blob-type": "BlockBlob",
        "If-None-Match": "*",
        "Content-Type": "application/octet-stream",
      })
    let response
    try {
      response = await transport(url, {
        method,
        body,
        headers,
        redirect: "error",
        signal: AbortSignal.timeout(20000),
      })
    } catch {
      throw Error("Private storage unavailable")
    }
    if (method === "DELETE" && response.status === 404) return
    if (!response.ok) throw Error("Private storage rejected request")
    if (method === "GET") {
      const length = Number(response.headers.get("content-length"))
      if (
        !Number.isSafeInteger(length) ||
        length <= 0 ||
        length > MAX_FILE_SIZE ||
        response.headers.get("content-encoding")
      )
        throw Error("Unexpected blob metadata")
      const buffer = Buffer.from(await response.arrayBuffer())
      if (buffer.length !== length || !matchesFileSignature(buffer, path.extname(key)))
        throw Error("Invalid private document")
      return buffer
    }
  }
  return {
    name: "azure",
    async save(file) {
      const ext = path.extname(file?.originalname || "").toLowerCase()
      if (
        !Buffer.isBuffer(file?.buffer) ||
        file.buffer.length > MAX_FILE_SIZE ||
        !MIME_TYPES.get(ext)?.includes(file.mimetype) ||
        !matchesFileSignature(file.buffer, ext)
      )
        throw Object.assign(Error("Invalid document content"), { status: 400 })
      const key = "azure-" + randomBytes(24).toString("hex") + ext
      await request(key, "PUT", file.buffer)
      return {
        key,
        originalName: path.basename(file.originalname).slice(0, 180),
        size: file.buffer.length,
        mimeType: file.mimetype,
      }
    },
    read: (key) => request(key, "GET"),
    remove: (key) => request(key, "DELETE"),
  }
}
module.exports = { container, create }
