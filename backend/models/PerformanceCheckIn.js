const mongoose = require("mongoose")

const actionItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true, maxlength: 500 },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    dueDate: { type: Date, required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
    completedAt: { type: Date, default: null }
  },
  { _id: true }
)

const performanceCheckInSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, min: 15, max: 180, default: 30 },
    status: {
      type: String,
      enum: ["Scheduled", "Completed", "Cancelled"],
      default: "Scheduled"
    },
    employeeNotes: { type: String, trim: true, default: "", maxlength: 4000 },
    managerNotes: { type: String, trim: true, default: "", maxlength: 4000 },
    actionItems: { type: [actionItemSchema], default: [] },
    history: [{
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      action: { type: String, required: true, maxlength: 200 },
      changedAt: { type: Date, default: Date.now }
    }]
  },
  { timestamps: true }
)

performanceCheckInSchema.index({ employee: 1, scheduledAt: 1 })
performanceCheckInSchema.index({ manager: 1, scheduledAt: 1 })

module.exports = mongoose.model("PerformanceCheckIn", performanceCheckInSchema)
