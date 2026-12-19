const mongoose = require("mongoose")

const probationReviewSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  onboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Onboarding", required: true, unique: true },
  joiningDate: { type: Date, required: true },
  probationStartDate: { type: Date, required: true },
  durationDays: { type: Number, min: 1, max: 730, required: true },
  expectedCompletionDate: { type: Date, required: true },
  reviewDate: { type: Date, required: true },
  reportingManager: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  hrReviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  managerComments: { type: String, trim: true, maxlength: 5000, default: "" },
  employeeFeedback: { type: String, trim: true, maxlength: 3000, default: "" },
  status: { type: String, enum: ["Upcoming", "Under Probation", "Pending Review", "Confirmed", "Extended"], default: "Upcoming" },
  extensionDays: { type: Number, min: 0, max: 365, default: 0 },
  confirmationApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  confirmationApprovedAt: { type: Date, default: null },
  history: [{
    action: { type: String, required: true, maxlength: 80 },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    note: { type: String, trim: true, maxlength: 500, default: "" },
    reviewDate: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true })

probationReviewSchema.index({ employee: 1, onboarding: 1 }, { unique: true })
probationReviewSchema.index({ status: 1, reviewDate: 1 })
probationReviewSchema.index({ reportingManager: 1, status: 1 })

module.exports = mongoose.model("ProbationReview", probationReviewSchema)
