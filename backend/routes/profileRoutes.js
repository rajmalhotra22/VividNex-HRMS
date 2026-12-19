const express = require("express")

const { rateLimit } = require("express-rate-limit")

const router = express.Router()

const {
  getMyProfile,
  updateProfile,
  uploadProfilePhoto,
  removeProfilePhoto,
  changePassword
} = require("../controllers/profileController")

const {
  protect
} = require("../middleware/authMiddleware")

const uploadPhoto = require(
  "../middleware/uploadMiddleware"
)

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  message: {
    message: "Too many attempts. Try again later."
  }
})

router.use(protect)

router.get("/", getMyProfile)

router.put("/", updateProfile)

router.post(
  "/photo",
  uploadPhoto,
  uploadProfilePhoto
)

router.delete(
  "/photo",
  removeProfilePhoto
)

router.put(
  "/change-password",
  passwordLimiter,
  changePassword
)

module.exports = router