const express = require("express")
const { rateLimit } = require("express-rate-limit")

const router = express.Router()

const {
  activateAccount,
  regenerateActivationLink,
  resendOtp
} = require("../controllers/activationController")

const {
  protect,
  authorize
} = require("../middleware/authMiddleware")

// Activation rate limiter

const activationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  message: {
    message: "Too many attempts. Please try again later."
  }
})

// Resend OTP rate limiter

const resendOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: {
    message: "Too many OTP requests. Please try again later."
  }
})

// Activate employee account

router.post(
  "/activate",
  activationLimiter,
  activateAccount
)

// Resend OTP

router.post(
  "/resend-otp",
  resendOtpLimiter,
  resendOtp
)

// Regenerate activation link

router.post(
  "/regenerate/:id",
  protect,
  authorize("Admin", "HR"),
  activationLimiter,
  regenerateActivationLink
)

module.exports = router