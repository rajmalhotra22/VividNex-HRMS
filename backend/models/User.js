const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")

const userSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },

    password: {
      type: String,
      required: true,
      minlength: 12,
      select: false,
      validate: {
        validator: (value) =>
          Buffer.byteLength(value) <= 72,
        message: "Password exceeds 72 bytes"
      }
    },

    role: {
      type: String,
      enum: ["Admin", "HR", "Manager", "Employee"],
      default: "Employee"
    },

    phone: {
      type: String,
      trim: true,
      default: ""
    },

    department: {
      type: String,
      trim: true,
      default: "Unassigned"
    },

    designation: {
      type: String,
      trim: true,
      default: ""
    },

    gender: {
      type: String,
      enum: [
        "Male",
        "Female",
        "Other",
        "Prefer not to say",
        ""
      ],
      default: ""
    },

    dateOfBirth: {
      type: Date,
      default: null
    },

    joiningDate: {
      type: Date,
      default: Date.now
    },

    employmentType: {
      type: String,
      enum: [
        "Full Time",
        "Part Time",
        "Intern",
        "Contract"
      ],
      default: "Full Time"
    },

    salary: {
      type: Number,
      min: 0,
      default: 0,
      select: false
    },

    address: {
      type: String,
      default: "",
      maxlength: 500
    },

    emergencyContact: {
      type: String,
      default: ""
    },

    profilePhoto: {
      type: String,
      default: ""
    },

    isActive: {
      type: Boolean,
      default: true
    },

    isDeleted: {
      type: Boolean,
      default: false
    },

    sessionId: {
      type: String,
      default: null,
      select: false
    },

    lastLogin: {
      type: Date,
      default: null
    },

    // Multi-factor authentication

    mfaSecret: {
      type: String,
      select: false
    },

    mfaCounter: {
      type: Number,
      select: false
    },

    mfaRecovery: {
      type: [String],
      default: undefined,
      select: false
    },

    mfaPending: {
      type: String,
      select: false
    },

    mfaUntil: {
      type: Date,
      select: false
    },

    passwordChangedAt: {
      type: Date,
      select: false
    },

    loginHistory: {
      type: [Date],
      select: false
    },

    // Password reset

    resetPasswordToken: {
      type: String,
      select: false
    },

    resetPasswordExpires: {
      type: Date,
      select: false
    },

    // Existing account activation token

    activationToken: {
      type: String,
      select: false
    },

    activationExpires: {
      type: Date,
      select: false
    },

    // New OTP-based account activation

    activationOtpHash: {
      type: String,
      select: false
    },

    activationOtpExpires: {
      type: Date,
      select: false
    },

    activationOtpAttempts: {
      type: Number,
      default: 0,
      min: 0,
      select: false
    },

    activationOtpSentAt: {
      type: Date,
      select: false
    },

    accountActivated: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
)

// Password hashing before saving

userSchema.pre("save", async function () {

  if (!this.isModified("password")) return

  this.passwordChangedAt = new Date()
  this.password = await bcrypt.hash(this.password, 12)

})

// Password verification

userSchema.methods.comparePassword = async function (
  password
) {
  return bcrypt.compare(password, this.password)
}

module.exports = mongoose.model("User", userSchema)
