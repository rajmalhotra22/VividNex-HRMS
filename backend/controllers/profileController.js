const User = require("../models/User")
const bcrypt = require("bcryptjs")
const { processProfilePhoto } = require("../services/profilePhotoService")

const profileFields = `
  employeeId
  name
  email
  role
  phone
  department
  designation
  gender
  dateOfBirth
  joiningDate
  employmentType
  address
  emergencyContact
  profilePhoto
  isActive
  lastLogin
`

// Get My Profile

const getMyProfile = async (req, res) => {

  try {

    const user = await User.findById(
      req.user._id
    ).select(profileFields)

    if (!user) {
      return res.status(404).json({
        message: "Profile not found"
      })
    }

    res.status(200).json({
      success: true,
      user
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to load profile"
    })

  }
}

// Update Personal Details

const updateProfile = async (req, res) => {

  try {

    const {
      phone,
      address,
      emergencyContact
    } = req.body

    if (
      typeof phone !== "string" ||
      typeof address !== "string" ||
      typeof emergencyContact !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid profile details"
      })
    }

    if (phone && !/^\d{10}$/.test(phone)) {

      return res.status(400).json({
        message: "Enter a valid 10-digit phone number"
      })

    }

    if (
      emergencyContact &&
      !/^\d{10}$/.test(emergencyContact)
    ) {

      return res.status(400).json({
        message: "Enter a valid emergency contact"
      })

    }

    if (address.length > 500) {

      return res.status(400).json({
        message: "Address is too long"
      })

    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          phone,
          address: address.trim(),
          emergencyContact
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    ).select(profileFields)

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to update profile"
    })

  }
}

// Upload Profile Photo

const uploadProfilePhoto = async (req, res) => {

  try {

    if (!req.file) {

      return res.status(400).json({
        message: "Please select a photo"
      })

    }

    const imageBuffer = await processProfilePhoto(req.file.buffer)
    if (!imageBuffer) {
      return res.status(400).json({
        message: "Unsupported image format"
      })
    }

    const profilePhoto =
      `data:image/webp;base64,${imageBuffer.toString("base64")}`

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          profilePhoto
        }
      },
      {
        returnDocument: "after"
      }
    ).select(profileFields)

    res.status(200).json({
      success: true,
      message: "Profile photo updated",
      user
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to process image"
    })

  }
}

// Remove Profile Photo

const removeProfilePhoto = async (req, res) => {

  try {

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          profilePhoto: ""
        }
      },
      {
        returnDocument: "after"
      }
    ).select(profileFields)

    res.status(200).json({
      success: true,
      message: "Profile photo removed",
      user
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to remove photo"
    })

  }
}

// Change Password

const changePassword = async (req, res) => {

  try {

    const {
      currentPassword,
      newPassword,
      confirmPassword
    } = req.body

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      typeof confirmPassword !== "string"
    ) {

      return res.status(400).json({
        message: "All password fields are required"
      })

    }

    if (
      newPassword.length < 12 ||
      Buffer.byteLength(newPassword) > 72 ||
      Buffer.byteLength(currentPassword) > 72
    ) {

      return res.status(400).json({
        message: "Use at least 12 characters and up to 72 bytes"
      })

    }

    if (newPassword !== confirmPassword) {

      return res.status(400).json({
        message: "New passwords do not match"
      })

    }

    if (currentPassword === newPassword) {

      return res.status(400).json({
        message: "Please choose a different password"
      })

    }

    const user = await User.findById(
      req.user._id
    ).select("+password")

    if (!user) {

      return res.status(404).json({
        message: "Account not found"
      })

    }

    const isMatch = await user.comparePassword(
      currentPassword
    )

    if (!isMatch) {

      return res.status(400).json({
        message: "Current password is incorrect"
      })

    }

    const hashedPassword = await bcrypt.hash(
      newPassword,
      12
    )

    const result = await User.updateOne(
      {
        _id: user._id,
        sessionId: req.sessionId,
        password: user.password
      },
      {
        $set: {
          password: hashedPassword,
          passwordChangedAt: new Date(),
          sessionId: null
        },
        $unset: {
          mfaPending:1, mfaUntil:1,
          resetPasswordToken: 1,
          resetPasswordExpires: 1
        }
      }
    )

    if (!result.modifiedCount) {

      return res.status(409).json({
        message: "Session changed. Please login again."
      })

    }

    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/"
    })

    res.status(200).json({
      success: true,
      message: "Password changed. Please login again."
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to change password"
    })

  }
}

module.exports = {
  getMyProfile,
  updateProfile,
  uploadProfilePhoto,
  removeProfilePhoto,
  changePassword
}