const mongoose = require("mongoose")
const { DOCUMENT_CATEGORIES } = require("../utils/documentRules")

const documentRequirementSchema = new mongoose.Schema({
  category: { type: String, required: true, enum: DOCUMENT_CATEGORIES },
  department: { type: String, trim: true, maxlength: 100, default: "" },
  dueWithinDays: { type: Number, min: 0, max: 3650, default: 30 },
  active: { type: Boolean, default: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true })

documentRequirementSchema.index({ category: 1, department: 1 }, { unique: true })
documentRequirementSchema.index({ active: 1, department: 1 })

module.exports = mongoose.models.DocumentRequirement ||
  mongoose.model("DocumentRequirement", documentRequirementSchema)
