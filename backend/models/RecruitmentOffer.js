const mongoose = require("mongoose")

const offerSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecruitmentApplication",
      required: true
    },
    designation: {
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
    joiningDate: {
      type: Date,
      required: true
    },
    salary: {
      type: Number,
      required: true,
      min: 0
    },
    salaryStructure: {
      type: String,
      default: "",
      maxlength: 3000
    },
    reportingManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    expiresAt: {
      type: Date,
      required: true
    },
    approvalStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending"
    },
    managerApproval: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending"
    },
    managerApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    status: {
      type: String,
      enum: ["Draft", "Pending Approval", "Approved", "Accepted", "Declined", "Expired", "Converted"],
      default: "Draft"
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
    responseAt: {
      type: Date,
      default: null
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
)

offerSchema.index({ application: 1 }, { unique: true })
offerSchema.index({ status: 1, expiresAt: 1 })

module.exports = mongoose.model("RecruitmentOffer", offerSchema)
