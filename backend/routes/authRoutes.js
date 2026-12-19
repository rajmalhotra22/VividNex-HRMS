const express = require("express")
const { rateLimit } = require("express-rate-limit")

const router = express.Router()

const {
  login,
  logout,
  getProfile
} = require("../controllers/authController")

const {
  protect
} = require("../middleware/authMiddleware")

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: {
    message: "Too many attempts. Try again later."
  }
})

const sso = require("../services/sso")
const ssoLimit = rateLimit({windowMs:60000,limit:20})
router.get("/sso/:provider",ssoLimit,sso.handle)
router.get("/sso/:provider/callback",ssoLimit,sso.handle)
const challenge = require("../services/loginChallenge")
router.get("/challenge",rateLimit({windowMs:60000,limit:40}),challenge.issue)
router.post("/login", loginLimiter, challenge.check, login)

const factor = require("../services/secondFactor")
router.get("/factor",protect,factor.status)
router.post("/factor",protect,rateLimit({limit:10,windowMs:900000}),factor.change)
router.get("/me", protect, getProfile)

router.post("/logout", protect, logout)

const recovery = require("../services/recovery")
const recoveryLimiter = rateLimit({ windowMs: 15 * 60000, limit: 8 })
router.post("/forgot", recoveryLimiter, (req, res) => {
  const message = require("../services/emailService").enabled()
    ? "If your account is eligible, check your email for a reset link."
    : "Request accepted. Email delivery is disabled in preview mode."
  res.status(202).json({ message })
  recovery.request(req.body?.email).catch(error => console.error("Recovery error", error.name))
})
router.post("/reset", recoveryLimiter, async (req, res) => {
  if (!await recovery.redeem(req.body || {})) return res.status(400).json({message:"Check the link and password requirements."})
  res.json({message:"Password updated. Sign in again."})
})
router.get("/history", protect, async (req, res) => {
  const user = await require("../models/User").findById(req.user._id).select("+loginHistory")
  res.json({ logins: user.loginHistory || [] })
})
module.exports = router