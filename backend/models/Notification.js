const mongoose = require("mongoose")
const categories = [
  "Welcome",
  "Activation",
  "Reset",
  "Onboarding",
  "Leave",
  "Attendance",
  "Task",
  "Interview",
  "Payroll",
  "Review",
  "Training",
  "Document",
  "Asset",
  "Birthday",
  "Anniversary",
  "Expense",
  "Helpdesk",
  "Announcement",
  "Holiday",
  "Exit",
  "Shift",
]
const recipient = { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
const schema = new mongoose.Schema(
  {
    recipient,
    category: { type: String, enum: categories, required: true },
    event: { type: String, required: true },
    message: { type: String, required: true, maxlength: 240 },
    readAt: { type: Date, default: null },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true },
)
schema.index({ recipient: 1, event: 1 }, { unique: true })
schema.index({ recipient: 1, archived: 1, createdAt: -1 })
const preferences = new mongoose.Schema({
  recipient: { ...recipient, unique: true },
  muted: [{ type: String, enum: categories }],
  browser: Boolean,
  emailPreview: Boolean,
  emailDelivery: Boolean,
})
const checkpoint = new mongoose.Schema({ _id: String, through: Date })
module.exports = {
  Checkpoint: mongoose.model("NotificationCheckpoint", checkpoint),
  categories,
  Notice: mongoose.model("Notification", schema),
  Preferences: mongoose.model("NotificationPreferences", preferences),
}
