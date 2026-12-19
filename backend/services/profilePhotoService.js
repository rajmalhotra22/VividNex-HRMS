const sharp = require("sharp")

async function processProfilePhoto(buffer) {
  const image = sharp(buffer, {
    limitInputPixels: 16000000
  })
  const metadata = await image.metadata()

  if (!["jpeg", "png", "webp"].includes(metadata.format)) {
    return null
  }

  return image
    .rotate()
    .resize(400, 400, {
      fit: "cover"
    })
    .webp({
      quality: 80
    })
    .toBuffer()
}

module.exports = {
  processProfilePhoto
}
