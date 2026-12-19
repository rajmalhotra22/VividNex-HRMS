const mongoose = require("mongoose")

const pathCourseSchema = new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse", required: true },
  position: { type: Number, min: 0, required: true },
  prerequisites: [{ type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse" }]
}, { _id: false })

const learningPathSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 3000, default: "" },
  skills: [{ type: String, trim: true, maxlength: 100 }],
  courses: { type: [pathCourseSchema], default: [] },
  assignedDepartments: [{ type: String, trim: true, maxlength: 80 }],
  active: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true })

learningPathSchema.index({ active: 1, title: 1 })

module.exports = mongoose.model("LearningPath", learningPathSchema)
