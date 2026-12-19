const mongoose = require("mongoose")

const generatedDocumentSchema = new mongoose.Schema({
  onboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Onboarding", required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: {
    type: String,
    enum: ["Joining Letter", "Employee Information Form", "Onboarding Completion Report", "Asset Acknowledgement", "Document Verification Summary", "Probation Confirmation Letter"],
    required: true
  },
  referenceNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
  version: { type: Number, min: 1, required: true },
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  issuedAt: { type: Date, required: true },
  snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  authorized: { type: Boolean, default: true }
}, { timestamps: true })

generatedDocumentSchema.index({ onboarding: 1, type: 1, version: -1 })
generatedDocumentSchema.index({ onboarding: 1, type: 1, version: 1 }, { unique: true })

module.exports = mongoose.model("OnboardingGeneratedDocument", generatedDocumentSchema)
