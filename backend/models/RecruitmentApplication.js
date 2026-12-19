const mongoose = require("mongoose")

const stages = [
  "Applied",
  "Screening",
  "Shortlisted",
  "Interview",
  "HR Discussion",
  "Offer Released",
  "Hired",
  "Rejected"
]

const applicationSchema = new mongoose.Schema(
  {
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "JobOpening",
      required: true
    },
    source: {
      type: String,
      enum: ["LinkedIn", "Referral", "Careers Page", "Job Board", "Agency", "Other"],
      default: "Other"
    },
    applicationDate: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: stages,
      default: "Applied"
    },
    assignedRecruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    notes: {
      type: String,
      default: "",
      maxlength: 5000
    },
    rejectionReason: {
      type: String,
      default: "",
      maxlength: 1000
    },
    statusHistory: [{
      status: { type: String, enum: stages, required: true },
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      changedAt: { type: Date, default: Date.now },
      note: { type: String, default: "", maxlength: 1000 }
    }],
    comments: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      message: { type: String, required: true, trim: true, maxlength: 2000 },
      createdAt: { type: Date, default: Date.now }
    }]
  },
  { timestamps: true }
)

applicationSchema.index({ candidate: 1, job: 1 }, { unique: true })
applicationSchema.index({ job: 1, status: 1, applicationDate: -1 })

module.exports = mongoose.model("RecruitmentApplication", applicationSchema)
