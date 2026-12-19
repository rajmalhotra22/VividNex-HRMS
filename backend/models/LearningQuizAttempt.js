const mongoose = require("mongoose")

const responseSchema = new mongoose.Schema({
  question: { type: mongoose.Schema.Types.ObjectId, required: true },
  answer: { type: mongoose.Schema.Types.Mixed, default: null },
  markedForReview: { type: Boolean, default: false }
}, { _id: false })

const quizQuestionSnapshotSchema = new mongoose.Schema({
  question: { type: mongoose.Schema.Types.ObjectId, required: true },
  prompt: { type: String, required: true },
  type: { type: String, required: true },
  options: [{ type: String }],
  correctOptions: [{ type: Number }],
  correctText: { type: String, default: "" },
  explanation: { type: String, default: "" },
  marks: { type: Number, required: true }
}, { _id: false })

const learningQuizAttemptSchema = new mongoose.Schema({
  enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "LearningEnrollment", required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse", required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  lesson: { type: mongoose.Schema.Types.ObjectId, required: true },
  attemptNumber: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ["Started", "Submitted", "Graded", "Expired"], default: "Started" },
  startedAt: { type: Date, required: true },
  expiresAt: { type: Date, default: null },
  submittedAt: { type: Date, default: null },
  questionSnapshot: { type: [quizQuestionSnapshotSchema], required: true },
  responses: { type: [responseSchema], default: [] },
  score: { type: Number, min: 0, default: null },
  totalMarks: { type: Number, min: 0, default: 0 },
  percentage: { type: Number, min: 0, max: 100, default: null },
  passed: { type: Boolean, default: null },
  manualGradingRequired: { type: Boolean, default: false }
}, { timestamps: true })

learningQuizAttemptSchema.index(
  { enrollment: 1, lesson: 1, attemptNumber: 1 },
  { unique: true }
)
learningQuizAttemptSchema.index({ employee: 1, course: 1, lesson: 1, createdAt: -1 })

module.exports = mongoose.model("LearningQuizAttempt", learningQuizAttemptSchema)
