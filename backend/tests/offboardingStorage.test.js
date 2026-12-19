const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs/promises")
const os = require("node:os")
const path = require("node:path")

test("offboarding private storage validates synthetic files and uses restricted permissions", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "vividnex-offboarding-"))
  const previous = process.env.OFFBOARDING_STORAGE_DIR
  process.env.OFFBOARDING_STORAGE_DIR = directory
  delete require.cache[require.resolve("../services/offboardingStorage")]
  const storage = require("../services/offboardingStorage")
  try {
    const pdf = Buffer.from("%PDF-1.7\nsynthetic offboarding evidence")
    const file = await storage.saveExitFile({
      originalname: "synthetic.pdf",
      mimetype: "application/pdf",
      size: pdf.length,
      buffer: pdf
    })
    const filePath = storage.getExitFilePath(file.storedName)
    assert.ok(filePath)
    assert.equal((await fs.stat(filePath)).mode & 0o777, 0o600)
    assert.equal(await fs.readFile(filePath, "utf8"), pdf.toString())
    assert.equal(storage.getExitFilePath("../private.pdf"), null)
    await assert.rejects(storage.saveExitFile({
      originalname: "synthetic.pdf",
      mimetype: "application/pdf",
      size: 12,
      buffer: Buffer.from("not pdf")
    }), /does not match/)
    await storage.removeExitFile(file.storedName)
    await assert.rejects(fs.stat(filePath), { code: "ENOENT" })
  } finally {
    if (previous === undefined) delete process.env.OFFBOARDING_STORAGE_DIR
    else process.env.OFFBOARDING_STORAGE_DIR = previous
    delete require.cache[require.resolve("../services/offboardingStorage")]
    await fs.rm(directory, { recursive: true, force: true })
  }
})
