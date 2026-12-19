const mongoose = require("mongoose")

const keyResultSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    target: { type: String, required: true, trim: true, maxlength: 200 },
    current: { type: String, trim: true, default: "", maxlength: 200 },
    progress: { type: Number, min: 0, max: 100, default: 0 }
  },
  { _id: true }
)

const performanceGoalSchema = new mongoose.Schema(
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
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, default: "", maxlength: 3000 },
    type: { type: String, enum: ["OKR", "KRA"], required: true },
    category: { type: String, trim: true, default: "", maxlength: 80 },
    weight: { type: Number, min: 1, max: 100, required: true },
    dueDate: { type: Date, required: true },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    status: {
      type: String,
      enum: ["Not Started", "In Progress", "At Risk", "Completed"],
      default: "Not Started"
    },
    keyResults: { type: [keyResultSchema], default: [] },
    history: [{
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      note: { type: String, trim: true, maxlength: 500 },
      changedAt: { type: Date, default: Date.now }
    }]
  },
  { timestamps: true }
)

performanceGoalSchema.index({ employee: 1, cycle: 1, status: 1 })

module.exports = mongoose.model("PerformanceGoal", performanceGoalSchema)
