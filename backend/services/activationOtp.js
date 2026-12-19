const crypto = require("crypto")
const bcrypt = require("bcryptjs")

const OTP_EXPIRY = 5 * 60 * 1000
const RESEND_COOLDOWN = 60 * 1000
const MAX_ATTEMPTS = 5

// Generate secure 6-digit OTP

function generateOtp() {
  return crypto.randomInt(0, 1000000)
    .toString()
    .padStart(6, "0")
}

// Securely hash OTP

async function hashOtp(otp) {
  return bcrypt.hash(otp, 12)
}

// Verify OTP

async function verifyOtp(otp, hashedOtp) {
  if (
    typeof otp !== "string" ||
    !/^\d{6}$/.test(otp) ||
    !hashedOtp
  ) {
    return false
  }

  return bcrypt.compare(otp, hashedOtp)
}

// Generate OTP and database fields

async function createOtp() {
  const otp = generateOtp()
  const hashedOtp = await hashOtp(otp)
  const now = Date.now()

  return {
    otp,

    fields: {
      activationOtpHash: hashedOtp,
      activationOtpExpires: new Date(now + OTP_EXPIRY),
      activationOtpAttempts: 0,
      activationOtpSentAt: new Date(now)
    }
  }
}

module.exports = {
  generateOtp,
  hashOtp,
  verifyOtp,
  createOtp,
  OTP_EXPIRY,
  RESEND_COOLDOWN,
  MAX_ATTEMPTS
}
