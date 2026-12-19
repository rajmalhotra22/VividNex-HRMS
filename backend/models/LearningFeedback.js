const mongoose = require("mongoose")

const learningFeedbackSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse", required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, select: false },
  anonymous: { type: Boolean, default: false },
  courseRating: { type: Number, min: 1, max: 5, required: true },
  instructorRating: { type: Number, min: 1, max: 5, required: true },
  contentRating: { type: Number, min: 1, max: 5, required: true },
  experienceRating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, trim: true, maxlength: 3000, default: "" },
  suggestions: { type: String, trim: true, maxlength: 3000, default: "" }
}, { timestamps: true })

learningFeedbackSchema.index({ course: 1, employee: 1 }, { unique: true })
learningFeedbackSchema.index({ course: 1, createdAt: -1 })

module.exports = mongoose.model("LearningFeedback", learningFeedbackSchema)
