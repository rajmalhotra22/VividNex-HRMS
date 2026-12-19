const mongoose = require("mongoose")

const historySchema = new mongoose.Schema({
  action: { type: String, enum: ["Issued", "Renewed", "Revoked"], required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  note: { type: String, trim: true, maxlength: 500, default: "" },
  createdAt: { type: Date, default: Date.now }
}, { _id: false })

const learningCertificateSchema = new mongoose.Schema({
  certificateId: { type: String, required: true, unique: true },
  verificationToken: { type: String, required: true, unique: true, select: false },
  enrollment: { type: mongoose.Schema.Types.ObjectId, ref: "LearningEnrollment", required: true, unique: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse", required: true },
  employeeName: { type: String, required: true, trim: true },
  courseTitle: { type: String, required: true, trim: true },
  instructorName: { type: String, trim: true, default: "" },
  durationMinutes: { type: Number, min: 0, required: true },
  completedAt: { type: Date, required: true },
  expiresAt: { type: Date, default: null },
  status: { type: String, enum: ["Active", "Expired", "Revoked"], default: "Active" },
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  history: { type: [historySchema], default: [] }
}, { timestamps: true })

learningCertificateSchema.index({ employee: 1, completedAt: -1 })

module.exports = mongoose.model("LearningCertificate", learningCertificateSchema)
