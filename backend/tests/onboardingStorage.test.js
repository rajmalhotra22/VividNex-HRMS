const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs/promises")
const os = require("node:os")
const path = require("node:path")

test("onboarding document storage keeps synthetic files private and rejects invalid signatures", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "vividnex-onboarding-"))
  const previous = process.env.ONBOARDING_STORAGE_DIR
  process.env.ONBOARDING_STORAGE_DIR = directory
  delete require.cache[require.resolve("../services/onboardingStorage")]
  const storage = require("../services/onboardingStorage")
  try {
    const pdf = Buffer.from("%PDF-1.7\nsynthetic onboarding document")
    const file = await storage.saveOnboardingFile({
      originalname: "synthetic.pdf",
      mimetype: "application/pdf",
      size: pdf.length,
      buffer: pdf
    })
    const filePath = storage.getOnboardingFilePath(file.key)
    assert.ok(filePath)
    assert.equal((await fs.stat(filePath)).mode & 0o777, 0o600)
    assert.equal(await fs.readFile(filePath, "utf8"), pdf.toString())
    assert.equal(storage.getOnboardingFilePath("../secret.pdf"), null)
    await assert.rejects(storage.saveOnboardingFile({
      originalname: "synthetic.pdf",
      mimetype: "application/pdf",
      size: 12,
      buffer: Buffer.from("not pdf")
    }), /does not match/)
    await storage.removeOnboardingFile(file.key)
    await assert.rejects(fs.stat(filePath), { code: "ENOENT" })
  } finally {
    if (previous === undefined) delete process.env.ONBOARDING_STORAGE_DIR
    else process.env.ONBOARDING_STORAGE_DIR = previous
    delete require.cache[require.resolve("../services/onboardingStorage")]
    await fs.rm(directory, { recursive: true, force: true })
  }
})
