const multer = require("multer")

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, callback) => {
    const allowed = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ]

    if (allowed.includes(file.mimetype)) {
      callback(null, true)
    } else {
      callback(new Error("Resume must be a PDF, DOC, or DOCX file"))
    }
  }
})

function uploadResume(req, res, next) {
  upload.single("resume")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.code === "LIMIT_FILE_SIZE"
          ? "Resume must be 5 MB or smaller"
          : error.message
      })
    }
    next()
  })
}

module.exports = uploadResume
