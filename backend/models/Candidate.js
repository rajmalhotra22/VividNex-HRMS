const mongoose = require("mongoose")

const candidateSchema = new mongoose.Schema(
  {
    candidateId: {
      type: String,
      required: true,
      unique: true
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
      lowercase: true,
      trim: true,
      unique: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20
    },
    location: {
      type: String,
      default: "",
      maxlength: 120
    },
    currentCompany: {
      type: String,
      default: "",
      maxlength: 120
    },
    experience: {
      type: Number,
      min: 0,
      default: 0
    },
    education: {
      type: String,
      default: "",
      maxlength: 500
    },
    skills: {
      type: [String],
      default: []
    },
    currentSalary: {
      type: Number,
      min: 0,
      default: 0
    },
    expectedSalary: {
      type: Number,
      min: 0,
      default: 0
    },
    noticePeriod: {
      type: String,
      default: "",
      maxlength: 80
    },
    linkedInUrl: {
      type: String,
      default: "",
      maxlength: 300
    },
    portfolioUrl: {
      type: String,
      default: "",
      maxlength: 300
    },
    photo: {
      type: String,
      default: ""
    },
    resume: {
      filename: { type: String, default: "" },
      contentType: { type: String, default: "" },
      size: { type: Number, default: 0 },
      data: { type: Buffer, select: false }
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
)

module.exports = mongoose.model("Candidate", candidateSchema)
