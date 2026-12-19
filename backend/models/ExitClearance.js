const mongoose = require("mongoose")
const { CLEARANCE_STATUSES } = require("../utils/offboardingRules")

const clearanceItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  department: { type: String, required: true, trim: true, maxlength: 100 },
  responsibleRole: { type: String, enum: ["HR", "Manager", "Admin"], required: true },
  responsibleUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  required: { type: Boolean, default: true },
  dueDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
  status: { type: String, enum: CLEARANCE_STATUSES, default: "Pending" },
  remarks: { type: String, trim: true, maxlength: 2000, default: "" },
  evidenceFiles: [{ type: mongoose.Schema.Types.ObjectId, ref: "ExitFile" }],
  completedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  completedAt: { type: Date },
  history: [{
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fromStatus: { type: String, enum: CLEARANCE_STATUSES },
    toStatus: { type: String, enum: CLEARANCE_STATUSES, required: true },
    remarks: { type: String, trim: true, maxlength: 2000, default: "" },
    createdAt: { type: Date, default: Date.now }
  }]
}, { _id: true })

const exitClearanceSchema = new mongoose.Schema({
  offboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Offboarding", required: true, unique: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  items: { type: [clearanceItemSchema], default: [] }
}, { timestamps: true })

module.exports = mongoose.models.ExitClearance || mongoose.model("ExitClearance", exitClearanceSchema)
