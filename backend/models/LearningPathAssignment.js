const mongoose = require("mongoose")

const historySchema = new mongoose.Schema({
  action: { type: String, required: true, maxlength: 100 },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now }
}, { _id: false })

const learningPathAssignmentSchema = new mongoose.Schema({
  path: { type: mongoose.Schema.Types.ObjectId, ref: "LearningPath", required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  deadline: { type: Date, default: null },
  active: { type: Boolean, default: true },
  history: { type: [historySchema], default: [] }
}, { timestamps: true })

learningPathAssignmentSchema.index({ path: 1, employee: 1 }, { unique: true })
learningPathAssignmentSchema.index({ employee: 1, active: 1, deadline: 1 })

module.exports = mongoose.model("LearningPathAssignment", learningPathAssignmentSchema)
