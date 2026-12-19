const User = require("../models/User")
const crypto = require("crypto")
const bcrypt = require("bcryptjs")

const {
  verifyOtp,
  MAX_ATTEMPTS,
  RESEND_COOLDOWN
} = require("../services/activationOtp")

// Activate employee account

const activateAccount = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store")

    const {
      token,
      otp,
      password,
      confirmPassword
    } = req.body || {}

    // Validate activation token

    if (
      typeof token !== "string" ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      return res.status(400).json({
        message: "Invalid activation link"
      })
    }

    // Validate OTP

    if (
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        message: "Enter a valid 6-digit OTP"
      })
    }

    // Validate password

    if (
      typeof password !== "string" ||
      typeof confirmPassword !== "string"
    ) {
      return res.status(400).json({
        message: "Password is required"
      })
    }

    if (password.length < 12) {
      return res.status(400).json({
        message: "Password must contain at least 12 characters"
      })
    }

    if (Buffer.byteLength(password) > 72) {
      return res.status(400).json({
        message: "Password exceeds maximum length"
      })
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        message: "Passwords do not match"
      })
    }

    // Hash activation token

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex")

    const filter = {
      activationToken: hashedToken,
      activationExpires: { $gt: new Date() },
      accountActivated: false,
      isDeleted: { $ne: true }
    }

    // Find pending employee

    const employee = await User.findOne(filter)
      .select(
        "employeeId email +activationOtpHash +activationOtpExpires +activationOtpAttempts"
      )

    if (!employee) {
      return res.status(400).json({
        message: "Activation link is invalid or expired"
      })
    }

    // Check OTP expiry

    if (
      !employee.activationOtpHash ||
      !employee.activationOtpExpires ||
      employee.activationOtpExpires <= new Date()
    ) {
      return res.status(400).json({
        message: "OTP expired. Please request a new OTP."
      })
    }

    // Check maximum attempts

    if (employee.activationOtpAttempts >= MAX_ATTEMPTS) {
      return res.status(429).json({
        message: "Maximum OTP attempts exceeded. Request a new OTP."
      })
    }

    // Reserve OTP attempt atomically

    const attempt = await User.findOneAndUpdate(
      {
        ...filter,
        _id: employee._id,
        email: employee.email,
        activationExpires: { $gt: new Date() },
        activationOtpHash: employee.activationOtpHash,
        activationOtpExpires: { $gt: new Date() },
        activationOtpAttempts: { $lt: MAX_ATTEMPTS }
      },
      {
        $inc: {
          activationOtpAttempts: 1
        }
      },
      {
        returnDocument: "after"
      }
    ).select("+activationOtpAttempts")

    if (!attempt) {
      return res.status(400).json({
        message: "OTP expired, changed or attempt limit reached"
      })
    }

    // Verify OTP

    const isOtpValid = await verifyOtp(
      otp,
      employee.activationOtpHash
    )

    if (!isOtpValid) {
      return res.status(400).json({
        message: "Incorrect OTP",
        attemptsRemaining: Math.max(
          0,
          MAX_ATTEMPTS - attempt.activationOtpAttempts
        )
      })
    }

    // Hash new password

    const hashedPassword = await bcrypt.hash(
      password,
      12
    )

    // Activate account and remove used OTP

    const activatedEmployee = await User.findOneAndUpdate(
      {
        ...filter,
        _id: employee._id,
        email: employee.email,
        activationExpires: { $gt: new Date() },
        activationOtpHash: employee.activationOtpHash,
        activationOtpExpires: { $gt: new Date() }
      },
      {
        $set: {
          password: hashedPassword,
          passwordChangedAt: new Date(),
          accountActivated: true,
          isActive: true,
          sessionId: null
        },

        $unset: {
          activationToken: 1,
          activationExpires: 1,
          activationOtpHash: 1,
          activationOtpExpires: 1,
          activationOtpAttempts: 1,
          activationOtpSentAt: 1
        }
      },
      {
        returnDocument: "after"
      }
    ).select("employeeId name")

    if (!activatedEmployee) {
      return res.status(400).json({
        message: "OTP or activation link expired or already used"
      })
    }

    // Send welcome notification

    try {
      await require("../services/notifications").publish(
        activatedEmployee._id,
        "Welcome",
        "activation",
        "Your VividNex account is active."
      )
    } catch {
      console.error("Welcome notification unavailable")
    }

    return res.status(200).json({
      success: true,
      message: "Account activated successfully",
      employeeId: activatedEmployee.employeeId
    })

  } catch (error) {
    return res.status(500).json({
      message: "Unable to activate account"
    })
  }
}

// Regenerate activation link

const regenerateActivationLink = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store")

    if (!require("mongoose").isObjectIdOrHexString(req.params.id))
      return res.status(400).json({ message: "Invalid employee ID" })

    const token = crypto
      .randomBytes(32)
      .toString("hex")

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex")

    const employee = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "Employee",
        accountActivated: false,
        isDeleted: { $ne: true }
      },
      {
        $set: {
          activationToken: hashedToken,
          activationExpires: new Date(
            Date.now() + 24 * 60 * 60 * 1000
          ),
          activationOtpAttempts: 0
        },

        $unset: {
          activationOtpHash: 1,
          activationOtpExpires: 1,
          activationOtpSentAt: 1
        }
      },
      {
        returnDocument: "after"
      }
    ).select("employeeId name")

    if (!employee) {
      return res.status(404).json({
        message: "Pending employee account not found"
      })
    }

    const activationLink =
      `${process.env.CLIENT_URL || "http://localhost:5173"}/activate#${token}`

    const emailSent = await require(
      "../services/mailPreview"
    ).activation(activationLink)

    return res.status(200).json({
      success: true,

      message: emailSent === true
        ? "New activation link and OTP sent"
        : "Activation link generated but email delivery not confirmed",

      emailSent: emailSent === true,
      employeeId: employee.employeeId,
      activationLink
    })

  } catch (error) {
    return res.status(500).json({
      message: "Unable to generate activation link"
    })
  }
}

// Resend activation OTP

const resendOtp = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store")

    const { token } = req.body || {}

    // Validate activation token

    if (
      typeof token !== "string" ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      return res.status(400).json({
        message: "Invalid activation link"
      })
    }

    // Hash activation token

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex")

    // Find pending employee

    const employee = await User.findOne({
      activationToken: hashedToken,
      activationExpires: { $gt: new Date() },
      accountActivated: false,
      isDeleted: { $ne: true }
    }).select("+activationOtpSentAt")

    if (!employee) {
      return res.status(400).json({
        message: "Activation link is invalid or expired"
      })
    }

    // Check 60-second resend cooldown

    if (employee.activationOtpSentAt) {
      const elapsed =
        Date.now() -
        employee.activationOtpSentAt.getTime()

      if (elapsed < RESEND_COOLDOWN) {
        const retryAfter = Math.ceil(
          (RESEND_COOLDOWN - elapsed) / 1000
        )

        res.set(
          "Retry-After",
          String(retryAfter)
        )

        return res.status(429).json({
          message: `Please wait ${retryAfter} seconds before requesting another OTP`,
          retryAfter
        })
      }
    }

    // Reuse existing activation link

    const activationLink =
      `${process.env.CLIENT_URL || "http://localhost:5173"}/activate#${token}`

    // Generate and send new OTP

    const emailSent = await require(
      "../services/mailPreview"
    ).activation(activationLink)

    if (emailSent !== true) {
      return res.status(503).json({
        emailSent: false,
        message: "Unable to send OTP. Please try again later."
      })
    }

    return res.status(200).json({
      success: true,
      emailSent: true,
      message: "New OTP sent to your registered email",
      expiresIn: 300,
      resendAfter: 60
    })

  } catch (error) {
    return res.status(500).json({
      message: "Unable to resend OTP"
    })
  }
}

// Export all controllers

module.exports = {
  activateAccount,
  regenerateActivationLink,
  resendOtp
}