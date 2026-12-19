const mongoose = require("mongoose")

const resourceSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 180 },
  key: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true, min: 1 }
}, { _id: true })

const questionSchema = new mongoose.Schema({
  prompt: { type: String, required: true, trim: true, maxlength: 2000 },
  type: {
    type: String,
    enum: ["Single Choice", "Multiple Choice", "True or False", "Short Answer"],
    required: true
  },
  options: [{ type: String, trim: true, maxlength: 500 }],
  correctOptions: [{ type: Number, min: 0 }],
  correctText: { type: String, trim: true, maxlength: 2000, select: false },
  explanation: { type: String, trim: true, maxlength: 2000, select: false },
  marks: { type: Number, default: 1, min: 0.1, max: 100 }
}, { _id: true })

const assignmentSchema = new mongoose.Schema({
  title: { type: String, trim: true, maxlength: 160 },
  instructions: { type: String, trim: true, maxlength: 5000 },
  dueDate: { type: Date, default: null },
  maximumMarks: { type: Number, min: 1, max: 10000, default: 100 },
  allowedTypes: {
    type: [String],
    enum: ["Text", "File"],
    default: ["Text", "File"]
  },
  allowedExtensions: {
    type: [String],
    default: [".pdf", ".doc", ".docx", ".txt", ".png", ".jpg", ".jpeg"]
  },
  allowLateSubmission: { type: Boolean, default: false },
  allowResubmission: { type: Boolean, default: true },
  required: { type: Boolean, default: true }
}, { _id: false })

const lessonSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  type: {
    type: String,
    enum: ["Video", "PDF", "Text Article", "External Learning Link", "Quiz", "Assignment", "Live Training Session"],
    default: "Text Article"
  },
  description: { type: String, trim: true, maxlength: 3000, default: "" },
  content: { type: String, trim: true, maxlength: 20000, default: "" },
  videoUrl: { type: String, trim: true, maxlength: 1000, default: "" },
  externalUrl: { type: String, trim: true, maxlength: 1000, default: "" },
  resources: { type: [resourceSchema], default: [] },
  durationMinutes: { type: Number, min: 0, max: 10000, default: 0 },
  mandatory: { type: Boolean, default: true },
  position: { type: Number, min: 0, default: 0 },
  quiz: {
    title: { type: String, trim: true, maxlength: 160, default: "" },
    instructions: { type: String, trim: true, maxlength: 3000, default: "" },
    passingPercentage: { type: Number, min: 0, max: 100, default: 70 },
    timeLimitMinutes: { type: Number, min: 0, max: 600, default: 0 },
    maximumAttempts: { type: Number, min: 1, max: 20, default: 3 },
    randomizeQuestions: { type: Boolean, default: false },
    randomizeAnswers: { type: Boolean, default: false },
    resultVisibility: {
      type: String,
      enum: ["Immediately", "After Course Completion", "After Deadline"],
      default: "Immediately"
    },
    allowRetake: { type: Boolean, default: true },
    negativeMarking: { type: Boolean, default: false },
    deadline: { type: Date, default: null },
    questions: { type: [questionSchema], default: [] }
  },
  assignment: { type: assignmentSchema, default: () => ({}) },
  liveSession: { type: mongoose.Schema.Types.ObjectId, ref: "LearningSession", default: null }
}, { timestamps: true })

const chapterSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  position: { type: Number, min: 0, default: 0 },
  lessons: { type: [lessonSchema], default: [] }
}, { _id: true })

const moduleSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  position: { type: Number, min: 0, default: 0 },
  chapters: { type: [chapterSchema], default: [] }
}, { _id: true })

const historySchema = new mongoose.Schema({
  action: { type: String, required: true, maxlength: 100 },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: false })

const learningCourseSchema = new mongoose.Schema({
  courseId: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, trim: true, maxlength: 5000, default: "" },
  thumbnailUrl: { type: String, trim: true, maxlength: 1000, default: "" },
  thumbnailKey: { type: String, default: "" },
  resources: { type: [resourceSchema], default: [] },
  category: { type: String, required: true, trim: true, maxlength: 100 },
  instructorName: { type: String, trim: true, maxlength: 120, default: "" },
  instructorProfile: { type: String, trim: true, maxlength: 2000, default: "" },
  instructorUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  difficulty: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
  durationMinutes: { type: Number, min: 1, max: 100000, required: true },
  objectives: [{ type: String, trim: true, maxlength: 300 }],
  prerequisites: [{ type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse" }],
  skillsCovered: [{ type: String, trim: true, maxlength: 100 }],
  assignedDepartments: [{ type: String, trim: true, maxlength: 80 }],
  assignedEmployees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  enrollmentDeadline: { type: Date, default: null },
  completionDeadline: { type: Date, default: null },
  passingPercentage: { type: Number, min: 0, max: 100, default: 70 },
  mandatory: { type: Boolean, default: false },
  certificateAvailable: { type: Boolean, default: true },
  certificateValidityDays: { type: Number, min: 0, max: 36500, default: 0 },
  language: { type: String, trim: true, maxlength: 40, default: "English" },
  status: { type: String, enum: ["Draft", "Published", "Archived"], default: "Draft" },
  allowSelfEnrollment: { type: Boolean, default: true },
  enrollmentApprovalRequired: { type: Boolean, default: false },
  sequentialLearning: { type: Boolean, default: true },
  modules: { type: [moduleSchema], default: [] },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  history: { type: [historySchema], default: [] }
}, { timestamps: true })

learningCourseSchema.index({ status: 1, category: 1, createdAt: -1 })
learningCourseSchema.index({ assignedDepartments: 1, status: 1 })

module.exports = mongoose.model("LearningCourse", learningCourseSchema)
