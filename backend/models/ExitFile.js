const mongoose = require("mongoose")

const exitFileSchema = new mongoose.Schema({
  offboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Offboarding", required: true, index: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  category: {
    type: String,
    enum: ["Resignation Letter", "Clearance Evidence", "Handover", "Asset Return Evidence", "Settlement Support"],
    required: true
  },
  originalName: { type: String, required: true, trim: true, maxlength: 180 },
  storedName: { type: String, required: true, unique: true },
  mimeType: { type: String, required: true, enum: ["application/pdf", "image/jpeg", "image/png"] },
  size: { type: Number, required: true, min: 1, max: 10 * 1024 * 1024 },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  relatedRecord: { type: mongoose.Schema.Types.ObjectId },
  relatedItem: { type: mongoose.Schema.Types.ObjectId },
  active: { type: Boolean, default: true }
}, { timestamps: true })

module.exports = mongoose.models.ExitFile || mongoose.model("ExitFile", exitFileSchema)
