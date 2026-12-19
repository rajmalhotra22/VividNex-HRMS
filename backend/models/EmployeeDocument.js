const mongoose = require("mongoose")

const employeeDocumentSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  onboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Onboarding", required: true },
  category: { type: String, required: true, trim: true, maxlength: 100 },
  required: { type: Boolean, default: false },
  expiryDate: { type: Date, default: null },
  status: {
    type: String,
    enum: ["Pending Verification", "Verified", "Rejected", "Resubmission Required", "Expired"],
    default: "Pending Verification"
  },
  currentVersion: { type: Number, default: 1 },
  versions: [{
    storageKey: { type: String, required: true },
    originalName: { type: String, required: true, maxlength: 180 },
    mimeType: { type: String, required: true, maxlength: 100 },
    size: { type: Number, required: true, min: 1 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    uploadedAt: { type: Date, default: Date.now },
    expiryDate: { type: Date, default: null },
    status: { type: String, enum: ["Pending Verification", "Verified", "Rejected", "Resubmission Required", "Expired"], default: "Pending Verification" },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
    remarks: { type: String, trim: true, maxlength: 500, default: "" }
  }],
  history: [{
    action: { type: String, required: true, maxlength: 80 },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, trim: true, maxlength: 500, default: "" },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true })

employeeDocumentSchema.index({ onboarding: 1, category: 1 }, { unique: true })
employeeDocumentSchema.index({ employee: 1, status: 1 })

module.exports = mongoose.model("EmployeeDocument", employeeDocumentSchema)
