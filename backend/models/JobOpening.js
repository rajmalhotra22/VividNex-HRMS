const mongoose = require("mongoose")

const jobOpeningSchema = new mongoose.Schema(
  {
    jobId: {
      type: String,
      required: true,
      unique: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true
    },
    hiringManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 12000
    },
    requiredSkills: {
      type: [String],
      default: []
    },
    minimumExperience: {
      type: Number,
      min: 0,
      default: 0
    },
    maximumExperience: {
      type: Number,
      min: 0,
      default: 0
    },
    minimumSalary: {
      type: Number,
      min: 0,
      default: 0
    },
    maximumSalary: {
      type: Number,
      min: 0,
      default: 0
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    workplace: {
      type: String,
      enum: ["Remote", "Hybrid", "On-site"],
      default: "On-site"
    },
    employmentType: {
      type: String,
      enum: ["Full Time", "Part Time", "Internship", "Contract"],
      default: "Full Time"
    },
    vacancies: {
      type: Number,
      min: 1,
      default: 1
    },
    applicationDeadline: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: ["Draft", "Pending Approval", "Open", "Closed", "Archived"],
      default: "Draft"
    },
    managerApproval: {
      type: String,
      enum: ["Pending", "Approved", "Rejected", "Not Required"],
      default: "Pending"
    },
    managerApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    managerApprovedAt: {
      type: Date,
      default: null
    },
    approvalStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending"
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    approvedAt: {
      type: Date,
      default: null
    },
    approvalComment: {
      type: String,
      default: "",
      maxlength: 500
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    archivedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
)

jobOpeningSchema.index({ status: 1, department: 1, createdAt: -1 })

module.exports = mongoose.model("JobOpening", jobOpeningSchema)
