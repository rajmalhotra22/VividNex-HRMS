const test = require("node:test")
const assert = require("node:assert/strict")
const sharp = require("sharp")

const { processProfilePhoto } = require("../services/profilePhotoService")

test("profile photo processing creates a 400px WebP image", async () => {
  const source = await sharp({
    create: {
      width: 32,
      height: 24,
      channels: 4,
      background: "#2864dc"
    }
  }).png().toBuffer()

  const result = await processProfilePhoto(source)
  const metadata = await sharp(result).metadata()

  assert.equal(metadata.format, "webp")
  assert.equal(metadata.width, 400)
  assert.equal(metadata.height, 400)
})

test("profile photo processing rejects unsupported image formats", async () => {
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="24"></svg>')
  assert.equal(await processProfilePhoto(svg), null)
})
