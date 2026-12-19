const multer = require("multer")

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"]
    callback(
      allowed.includes(file.mimetype)
        ? null
        : new Error("Photo must be a JPG, PNG, or WEBP image"),
      allowed.includes(file.mimetype)
    )
  }
})

function uploadPhoto(req, res, next) {
  upload.single("photo")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.code === "LIMIT_FILE_SIZE"
          ? "Photo must be 2 MB or smaller"
          : error.message
      })
    }
    next()
  })
}

module.exports = uploadPhoto
