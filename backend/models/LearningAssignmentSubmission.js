const mongoose = require("mongoose")

const revisionSchema = new mongoose.Schema({
  text: { type: String, trim: true, maxlength: 12000, default: "" },
  fileKey: { type: String, default: "" },
  fileName: { type: String, default: "" },
  mimeType: { type: String, default: "" },
  submittedAt: { type: Date, default: Date.now },
  isLate: { type: Boolean, default: false }
}, { _id: true })

const historySchema = new mongoose.Schema({
  status: { type: String, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  note: { type: String, trim: true, maxlength: 1000, default: "" },
  createdAt: { type: Date, default: Date.now }
}, { _id: false })

const learningAssignmentSubmissionSchema = new mongoose.Schema({
  enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "LearningEnrollment", required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse", required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  lesson: { type: mongoose.Schema.Types.ObjectId, required: true },
  status: {
    type: String,
    enum: ["Pending", "Submitted", "Under Evaluation", "Revision Required", "Graded"],
    default: "Pending"
  },
  revisions: { type: [revisionSchema], default: [] },
  marks: { type: Number, min: 0, default: null },
  feedback: { type: String, trim: true, maxlength: 5000, default: "" },
  gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  gradedAt: { type: Date, default: null },
  history: { type: [historySchema], default: [] }
}, { timestamps: true })

learningAssignmentSubmissionSchema.index(
  { enrollment: 1, lesson: 1 },
  { unique: true }
)
learningAssignmentSubmissionSchema.index({ course: 1, status: 1, updatedAt: -1 })

module.exports = mongoose.model("LearningAssignmentSubmission", learningAssignmentSubmissionSchema)
