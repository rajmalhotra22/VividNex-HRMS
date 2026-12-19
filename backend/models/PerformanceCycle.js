const mongoose = require("mongoose")

const performanceCycleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      unique: true
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    selfReviewDeadline: { type: Date, default: null },
    managerReviewDeadline: { type: Date, default: null },
    status: {
      type: String,
      enum: ["Draft", "Open", "Calibration", "Completed"],
      default: "Draft"
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    history: [{
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      status: { type: String, required: true },
      changedAt: { type: Date, default: Date.now }
    }],
    completedAt: { type: Date, default: null }
  },
  { timestamps: true }
)

performanceCycleSchema.index({ status: 1, startDate: -1 })

module.exports = mongoose.model("PerformanceCycle", performanceCycleSchema)
