const mongoose = require("mongoose")

const performanceAppraisalSchema = new mongoose.Schema(
  {
    cycle: { type: mongoose.Schema.Types.ObjectId, ref: "PerformanceCycle", required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["Draft", "Pending Approval", "Approved", "Declined"],
      default: "Draft"
    },
    promotionRecommendation: { type: String, trim: true, default: "", maxlength: 1000 },
    salaryRecommendation: { type: Number, min: 0, default: null },
    bonusRecommendation: { type: Number, min: 0, default: null },
    rationale: { type: String, trim: true, required: true, maxlength: 3000 },
    decisionNote: { type: String, trim: true, default: "", maxlength: 1000 },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    decidedAt: { type: Date, default: null },
    history: [{
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      status: { type: String, required: true },
      changedAt: { type: Date, default: Date.now }
    }]
  },
  { timestamps: true }
)

performanceAppraisalSchema.index({ cycle: 1, employee: 1 }, { unique: true })

module.exports = mongoose.model("PerformanceAppraisal", performanceAppraisalSchema)
