const mongoose = require("mongoose")

const participantSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["Registered", "Attended", "Absent", "Cancelled"], default: "Registered" },
  feedbackRating: { type: Number, min: 1, max: 5, default: null },
  feedbackComment: { type: String, trim: true, maxlength: 2000, default: "" }
}, { _id: false })

const learningSessionSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, trim: true, maxlength: 3000, default: "" },
  type: { type: String, enum: ["Live Training", "Workshop", "Webinar", "Internal Training", "External Training"], default: "Internal Training" },
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  instructorName: { type: String, trim: true, maxlength: 120, default: "" },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse", default: null },
  startAt: { type: Date, required: true },
  endAt: { type: Date, required: true },
  timezone: { type: String, default: "Asia/Kolkata", immutable: true },
  format: { type: String, enum: ["Online", "Offline"], default: "Online" },
  meetingLink: { type: String, trim: true, maxlength: 1000, default: "" },
  location: { type: String, trim: true, maxlength: 500, default: "" },
  capacity: { type: Number, min: 1, max: 10000, default: 100 },
  departments: [{ type: String, trim: true, maxlength: 80 }],
  participants: { type: [participantSchema], default: [] },
  status: { type: String, enum: ["Scheduled", "Completed", "Cancelled"], default: "Scheduled" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true })

learningSessionSchema.index({ startAt: 1, status: 1 })
learningSessionSchema.index({ "participants.employee": 1, startAt: 1 })

module.exports = mongoose.model("LearningSession", learningSessionSchema)
