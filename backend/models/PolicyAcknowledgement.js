const mongoose = require("mongoose")

const policyAcknowledgementSchema = new mongoose.Schema({
  policy: { type: mongoose.Schema.Types.ObjectId, ref: "CompanyPolicy", required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  onboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Onboarding", required: true },
  version: { type: Number, required: true },
  acknowledgedAt: { type: Date, required: true },
  acknowledgementText: { type: String, required: true, maxlength: 300 }
}, { timestamps: true })

policyAcknowledgementSchema.index({ policy: 1, employee: 1, version: 1, onboarding: 1 }, { unique: true })
policyAcknowledgementSchema.index({ onboarding: 1 })

module.exports = mongoose.model("PolicyAcknowledgement", policyAcknowledgementSchema)
