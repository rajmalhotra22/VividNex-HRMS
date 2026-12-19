const mongoose = require("mongoose")

const companyPolicySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  active: { type: Boolean, default: true },
  mandatoryForOnboarding: { type: Boolean, default: false },
  currentVersion: { type: Number, min: 1, default: 1 },
  versions: [{
    version: { type: Number, required: true, min: 1 },
    content: { type: String, trim: true, maxlength: 40000, default: "" },
    attachmentKey: { type: String, default: "" },
    attachmentName: { type: String, trim: true, maxlength: 180, default: "" },
    effectiveDate: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    createdAt: { type: Date, default: Date.now },
    releaseNote: { type: String, trim: true, maxlength: 500, default: "" }
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true })

companyPolicySchema.index({ active: 1, mandatoryForOnboarding: 1 })

module.exports = mongoose.model("CompanyPolicy", companyPolicySchema)
