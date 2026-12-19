const mongoose = require("mongoose")

const performanceSkillSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    competency: { type: mongoose.Schema.Types.ObjectId, ref: "PerformanceCompetency", required: true },
    selfRating: { type: Number, min: 1, max: 5, default: null },
    assessedRating: { type: Number, min: 1, max: 5, default: null },
    notes: { type: String, trim: true, default: "", maxlength: 1000 },
    assessedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    assessedAt: { type: Date, default: null }
  },
  { timestamps: true }
)

performanceSkillSchema.index({ employee: 1, competency: 1 }, { unique: true })

module.exports = mongoose.model("PerformanceSkill", performanceSkillSchema)
