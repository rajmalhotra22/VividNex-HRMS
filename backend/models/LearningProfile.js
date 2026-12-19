const mongoose = require("mongoose")

const learningProfileSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  interests: [{ type: String, trim: true, maxlength: 100 }],
  selectedSkills: [{ type: String, trim: true, maxlength: 100 }],
  bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse" }]
}, { timestamps: true })

module.exports = mongoose.model("LearningProfile", learningProfileSchema)
