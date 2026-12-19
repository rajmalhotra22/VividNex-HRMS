const mongoose = require("mongoose")

const onboardingMeetingSchema = new mongoose.Schema({
  onboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Onboarding", required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  manager: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  topic: { type: String, required: true, trim: true, maxlength: 160 },
  startsAt: { type: Date, required: true },
  durationMinutes: { type: Number, min: 15, max: 180, default: 30 },
  location: { type: String, trim: true, maxlength: 180, default: "" },
  meetingLink: { type: String, trim: true, maxlength: 1000, default: "" },
  notes: { type: String, trim: true, maxlength: 2000, default: "" },
  status: { type: String, enum: ["Scheduled", "Completed", "Cancelled"], default: "Scheduled" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  history: [{
    action: { type: String, required: true, maxlength: 100 },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true })

onboardingMeetingSchema.index({ manager: 1, startsAt: 1, status: 1 })
onboardingMeetingSchema.index({ employee: 1, startsAt: 1, status: 1 })
onboardingMeetingSchema.index({ onboarding: 1, startsAt: 1 })

module.exports = mongoose.model("OnboardingMeeting", onboardingMeetingSchema)
