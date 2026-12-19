const mongoose = require("mongoose")

const milestoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    dueDate: { type: Date, required: true },
    completedAt: { type: Date, default: null }
  },
  { _id: true }
)

const performancePlanSchema = new mongoose.Schema(
  {
    cycle: { type: mongoose.Schema.Types.ObjectId, ref: "PerformanceCycle", default: null },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, required: true, trim: true, maxlength: 3000 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    milestones: { type: [milestoneSchema], default: [] },
    status: {
      type: String,
      enum: ["Draft", "Active", "Completed", "Escalated", "Cancelled"],
      default: "Draft"
    },
    outcome: { type: String, trim: true, default: "", maxlength: 2000 },
    history: [{
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      status: { type: String, required: true },
      note: { type: String, trim: true, maxlength: 500 },
      changedAt: { type: Date, default: Date.now }
    }]
  },
  { timestamps: true }
)

performancePlanSchema.index({ employee: 1, status: 1 })

module.exports = mongoose.model("PerformancePlan", performancePlanSchema)
