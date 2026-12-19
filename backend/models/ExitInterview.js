const mongoose = require("mongoose")
const { EXIT_INTERVIEW_STATUSES } = require("../utils/offboardingRules")

const responseSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true, maxlength: 500 },
  category: { type: String, trim: true, maxlength: 100, default: "General" },
  required: { type: Boolean, default: false },
  answer: { type: String, trim: true, maxlength: 3000, default: "" }
}, { _id: true })

const exitInterviewSchema = new mongoose.Schema({
  offboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Offboarding", required: true, unique: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  interviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  scheduledAt: { type: Date },
  endsAt: { type: Date },
  durationMinutes: { type: Number, min: 15, max: 480, default: 60 },
  timezone: { type: String, default: "Asia/Kolkata" },
  status: { type: String, enum: EXIT_INTERVIEW_STATUSES, default: "Not Scheduled" },
  mode: { type: String, enum: ["Online", "Offline"] },
  meetingLink: { type: String, trim: true, maxlength: 500, default: "" },
  location: { type: String, trim: true, maxlength: 200, default: "" },
  notes: { type: String, trim: true, maxlength: 3000, default: "" },
  employeeConsent: { type: Boolean, default: false },
  responses: { type: [responseSchema], default: [] },
  confidentialNotes: { type: String, trim: true, maxlength: 5000, default: "" },
  completedAt: { type: Date },
  completedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  history: [{
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, trim: true, maxlength: 120 },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true })

exitInterviewSchema.index({ scheduledAt: 1, interviewer: 1, status: 1 })

module.exports = mongoose.models.ExitInterview || mongoose.model("ExitInterview", exitInterviewSchema)
