const mongoose = require("mongoose")

const employeeBankDetailsSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  onboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Onboarding", required: true },
  accountHolderName: { type: String, required: true, trim: true, maxlength: 120, select: false },
  bankName: { type: String, required: true, trim: true, maxlength: 120, select: false },
  encryptedAccountNumber: { type: String, required: true, select: false },
  iv: { type: String, required: true, select: false },
  authTag: { type: String, required: true, select: false },
  lastFour: { type: String, required: true, select: false },
  ifscCode: { type: String, required: true, uppercase: true, trim: true, maxlength: 11, select: false },
  branchName: { type: String, trim: true, maxlength: 120, default: "", select: false },
  accountType: { type: String, enum: ["Savings", "Current", "Salary"], required: true, select: false },
  supportingDocument: { type: mongoose.Schema.Types.ObjectId, ref: "EmployeeDocument", default: null, select: false },
  status: { type: String, enum: ["Pending Verification", "Verified", "Rejected", "Resubmission Required"], default: "Pending Verification" },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  verifiedAt: { type: Date, default: null },
  verificationRemarks: { type: String, trim: true, maxlength: 500, default: "" },
  history: [{
    action: { type: String, required: true, maxlength: 80 },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    remarks: { type: String, trim: true, maxlength: 300, default: "" },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true })

employeeBankDetailsSchema.index({ onboarding: 1, status: 1 })

module.exports = mongoose.model("EmployeeBankDetails", employeeBankDetailsSchema)
