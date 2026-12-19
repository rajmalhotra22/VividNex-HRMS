const mongoose = require("mongoose")
const { SETTLEMENT_STATUSES } = require("../utils/offboardingRules")

const lineItemSchema = new mongoose.Schema({
  description: { type: String, required: true, trim: true, maxlength: 160 },
  kind: { type: String, enum: ["Earning", "Deduction"], required: true },
  amountPaise: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  source: { type: String, enum: ["Manual", "Pending Payroll Reference", "Leave Encashment Reference", "Asset Recovery Proposal", "Other Reference"], default: "Manual" },
  sourceReference: { type: String, trim: true, maxlength: 160, default: "" },
  notes: { type: String, trim: true, maxlength: 1000, default: "" },
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  enteredAt: { type: Date, default: Date.now }
}, { _id: true })

const settlementSchema = new mongoose.Schema({
  offboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Offboarding", required: true, unique: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  currency: { type: String, default: "INR", immutable: true },
  lineItems: { type: [lineItemSchema], default: [] },
  grossEarningsPaise: { type: Number, default: 0, min: 0 },
  totalDeductionsPaise: { type: Number, default: 0, min: 0 },
  netSettlementPaise: { type: Number, default: 0 },
  status: { type: String, enum: SETTLEMENT_STATUSES, default: "Draft" },
  employeeVisible: { type: Boolean, default: false },
  approval: {
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    comments: { type: String, trim: true, maxlength: 2000, default: "" }
  },
  paymentRecord: {
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    recordedAt: { type: Date },
    reference: { type: String, trim: true, maxlength: 160, default: "" },
    notes: { type: String, trim: true, maxlength: 1000, default: "" }
  },
  dispute: {
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    raisedAt: { type: Date },
    comments: { type: String, trim: true, maxlength: 2000, default: "" },
    resolution: { type: String, trim: true, maxlength: 2000, default: "" },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    resolvedAt: { type: Date }
  },
  auditHistory: [{
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, trim: true, maxlength: 120 },
    details: { type: String, trim: true, maxlength: 2000, default: "" },
    createdAt: { type: Date, default: Date.now }
  }],
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true })

module.exports = mongoose.models.FinalSettlement || mongoose.model("FinalSettlement", settlementSchema)
