const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs/promises")
const os = require("node:os")
const path = require("node:path")

const storageDirectory = path.join(os.tmpdir(), `vividnex-learning-test-${process.pid}`)
process.env.LEARNING_STORAGE_DIR = storageDirectory

const { removeLearningFile, saveLearningFile } = require("../services/learningStorage")

test.after(async () => {
  await fs.rm(storageDirectory, { recursive: true, force: true })
})

test("private learning uploads validate file signatures and save with restricted permissions", async () => {
  const saved = await saveLearningFile({
    originalname: "lesson.pdf",
    mimetype: "application/pdf",
    size: 8,
    buffer: Buffer.from("%PDF-1.7")
  })
  const filePath = path.join(storageDirectory, saved.key)
  const stat = await fs.stat(filePath)
  assert.equal(stat.mode & 0o777, 0o600)
  assert.equal((await fs.readFile(filePath)).toString(), "%PDF-1.7")
  await removeLearningFile(saved.key)
  await assert.rejects(fs.access(filePath))
  await assert.rejects(
    saveLearningFile({
      originalname: "spoofed.pdf",
      mimetype: "application/pdf",
      size: 8,
      buffer: Buffer.from("not pdf!")
    }),
    { status: 400 }
  )
})
