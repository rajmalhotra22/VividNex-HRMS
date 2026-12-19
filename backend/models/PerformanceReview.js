const mongoose = require("mongoose")

const ratingSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, trim: true, maxlength: 100 },
    rating: { type: Number, min: 1, max: 5, required: true },
    weight: { type: Number, min: 1, max: 100, required: true },
    comment: { type: String, trim: true, default: "", maxlength: 1000 }
  },
  { _id: false }
)

const performanceReviewSchema = new mongoose.Schema(
  {
    cycle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PerformanceCycle",
      required: true
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    type: { type: String, enum: ["Self", "Manager"], required: true },
    status: {
      type: String,
      enum: ["Draft", "Submitted", "Finalized"],
      default: "Draft"
    },
    ratings: { type: [ratingSchema], default: [] },
    overallScore: { type: Number, min: 1, max: 5, default: null },
    strengths: { type: String, trim: true, default: "", maxlength: 3000 },
    improvementAreas: { type: String, trim: true, default: "", maxlength: 3000 },
    summary: { type: String, trim: true, default: "", maxlength: 3000 },
    finalizedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    finalizedAt: { type: Date, default: null },
    history: [{
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      status: { type: String, required: true },
      changedAt: { type: Date, default: Date.now }
    }]
  },
  { timestamps: true }
)

performanceReviewSchema.index(
  { cycle: 1, employee: 1, reviewer: 1, type: 1 },
  { unique: true }
)
performanceReviewSchema.index({ employee: 1, cycle: 1, status: 1 })

module.exports = mongoose.model("PerformanceReview", performanceReviewSchema)
