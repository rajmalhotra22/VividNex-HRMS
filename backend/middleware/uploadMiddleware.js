const multer = require("multer")

const storage = multer.memoryStorage()

const upload = multer({
  storage,

  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1
  },

  fileFilter: (req, file, callback) => {

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ]

    if (allowedTypes.includes(file.mimetype)) {
      callback(null, true)
    } else {
      callback(
        new Error("Only JPG, PNG and WEBP images allowed")
      )
    }
  }
})

function uploadPhoto(req, res, next) {

  upload.single("photo")(req, res, (error) => {

    if (error) {

      return res.status(400).json({
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Maximum image size is 2 MB"
            : "Please select a valid image"
      })

    }

    next()
  })
}

module.exports = uploadPhoto