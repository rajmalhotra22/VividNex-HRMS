const mongoose = require("mongoose")

const exitDocumentSchema = new mongoose.Schema({
  offboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Offboarding", required: true, index: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  documentType: {
    type: String,
    enum: ["Experience Letter", "Relieving Letter", "Service Certificate", "Settlement Statement"],
    required: true
  },
  version: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ["Draft", "Approved", "Issued", "Superseded", "Revoked"], default: "Draft" },
  contentSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  approvedAt: { type: Date },
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  issuedAt: { type: Date },
  revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  revokedAt: { type: Date },
  revocationReason: { type: String, trim: true, maxlength: 1000, default: "" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true })

exitDocumentSchema.index({ offboarding: 1, documentType: 1, version: 1 }, { unique: true })

module.exports = mongoose.models.ExitDocument || mongoose.model("ExitDocument", exitDocumentSchema)
