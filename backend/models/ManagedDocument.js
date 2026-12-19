const mongoose = require("mongoose")

const documentVersionSchema = new mongoose.Schema({
  version: { type: Number, required: true, min: 1 },
  storageKey: { type: String, required: true, maxlength: 100 },
  originalName: { type: String, required: true, maxlength: 180 },
  mimeType: { type: String, required: true, maxlength: 100 },
  size: { type: Number, required: true, min: 1 },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  uploadedAt: { type: Date, default: Date.now }
}, { _id: true })

const managedDocumentSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  category: {
    type: String,
    required: true,
    enum: [
      "Personal",
      "Employment",
      "Education",
      "Experience",
      "Salary Slip",
      "Offer Letter",
      "Joining Letter",
      "Relieving Letter",
      "Company Policy",
      "Training Certificate",
      "Contract",
      "Department Document",
      "Other"
    ],
    index: true
  },
  folder: { type: String, trim: true, maxlength: 100, default: "General" },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  tags: [{ type: String, trim: true, lowercase: true, maxlength: 40 }],
  visibility: {
    type: String,
    enum: ["Private", "Shared", "Department", "Company"],
    default: "Private",
    index: true
  },
  sharedWith: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  department: { type: String, trim: true, maxlength: 100, default: "" },
  expiryDate: { type: Date, default: null, index: true },
  retentionUntil: { type: Date, default: null, index: true },
  legalHold: { type: Boolean, default: false },
  verificationStatus: {
    type: String,
    enum: ["Not Required", "Pending Verification", "Verified", "Rejected", "Resubmission Required", "Expired"],
    default: "Pending Verification",
    index: true
  },
  verification: {
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    remarks: { type: String, trim: true, maxlength: 1000, default: "" }
  },
  verificationHistory: [{
    status: {
      type: String,
      enum: ["Not Required", "Pending Verification", "Verified", "Rejected", "Resubmission Required", "Expired"],
      required: true
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    remarks: { type: String, trim: true, maxlength: 1000, default: "" },
    reviewedAt: { type: Date, default: Date.now }
  }],
  currentVersion: { type: Number, default: 1, min: 1 },
  versions: { type: [documentVersionSchema], required: true },
  starredBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  accessHistory: [{
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, enum: ["Previewed", "Downloaded"], required: true },
    version: { type: Number, required: true },
    accessedAt: { type: Date, default: Date.now }
  }],
  holdHistory: [{
    actor: { type: mongoose.Schema.Types.ObjectId, ref:"User", required:true },
    held: { type:Boolean, required:true },
    reference: { type:String, required:true, maxlength:120 },
    at: {type:Date, default:Date.now}
  }],
  archivedAt: { type: Date, default: null, index: true },
  archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true, optimisticConcurrency: true })

managedDocumentSchema.index({ employee: 1, category: 1, createdAt: -1 })
managedDocumentSchema.index({ visibility: 1, department: 1, createdAt: -1 })
managedDocumentSchema.index({ sharedWith: 1, createdAt: -1 })
managedDocumentSchema.index({ archivedAt: 1, createdAt: -1 })

module.exports = mongoose.models.ManagedDocument ||
  mongoose.model("ManagedDocument", managedDocumentSchema)
