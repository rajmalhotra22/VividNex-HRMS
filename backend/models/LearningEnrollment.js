const mongoose = require("mongoose")

const lessonProgressSchema = new mongoose.Schema({
  lesson: { type: mongoose.Schema.Types.ObjectId, required: true },
  completedAt: { type: Date, default: null },
  playbackPositionSeconds: { type: Number, min: 0, default: 0 },
  spentSeconds: { type: Number, min: 0, default: 0 },
  lastPlaybackAt: { type: Date, default: null },
  bookmarked: { type: Boolean, default: false },
  notes: { type: String, trim: true, maxlength: 5000, default: "" }
}, { _id: false })

const historySchema = new mongoose.Schema({
  status: { type: String, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  note: { type: String, trim: true, maxlength: 500, default: "" },
  createdAt: { type: Date, default: Date.now }
}, { _id: false })

const learningEnrollmentSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse", required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  status: {
    type: String,
    enum: ["Assigned", "Awaiting Approval", "Enrolled", "In Progress", "Completed", "Overdue", "Withdrawn"],
    default: "Enrolled"
  },
  dueDate: { type: Date, default: null },
  progressPercentage: { type: Number, min: 0, max: 100, default: 0 },
  startedAt: { type: Date, default: null },
  lastActivityAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  lessonProgress: { type: [lessonProgressSchema], default: [] },
  history: { type: [historySchema], default: [] }
}, { timestamps: true })

learningEnrollmentSchema.index({ employee: 1, course: 1 }, { unique: true })
learningEnrollmentSchema.index({ course: 1, status: 1 })
learningEnrollmentSchema.index({ employee: 1, dueDate: 1, status: 1 })

module.exports = mongoose.model("LearningEnrollment", learningEnrollmentSchema)
