const mongoose = require("mongoose")
const { EXIT_TYPES, OFFBOARDING_STATUSES, RESIGNATION_REASONS } = require("../utils/offboardingRules")

const historySchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true, trim: true, maxlength: 120 },
  fromStatus: { type: String, enum: OFFBOARDING_STATUSES },
  toStatus: { type: String, enum: OFFBOARDING_STATUSES },
  comments: { type: String, trim: true, maxlength: 2000, default: "" },
  createdAt: { type: Date, default: Date.now }
}, { _id: true })

const noticeSchema = new mongoose.Schema({
  ruleId: { type: mongoose.Schema.Types.ObjectId },
  calendarType: { type: String, enum: ["Calendar Days", "Working Days"] },
  noticeDays: { type: Number, min: 1, max: 730 },
  countStartDate: { type: Boolean },
  nonWorkingWeekdays: [{ type: Number, min: 0, max: 6 }],
  holidayDates: [{ type: String, match: /^\d{4}-\d{2}-\d{2}$/ }],
  noticeStartDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
  proposedLastWorkingDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
  confirmedLastWorkingDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
  managerRecommendedDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
  managerRecommendation: { type: String, trim: true, maxlength: 2000, default: "" },
  overrideReason: { type: String, trim: true, maxlength: 2000, default: "" },
  earlyReleaseRequested: { type: Boolean, default: false },
  earlyReleaseRequestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  earlyReleaseRequestedAt: { type: Date },
  earlyReleaseReason: { type: String, trim: true, maxlength: 1000, default: "" },
  statusBeforeEarlyRelease: { type: String, enum: OFFBOARDING_STATUSES },
  buyoutRequested: { type: Boolean, default: false },
  buyoutReason: { type: String, trim: true, maxlength: 1000, default: "" },
  buyoutDecision: { type: String, enum: ["Pending", "Approved", "Declined"] },
  buyoutDecisionBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  buyoutDecisionAt: { type: Date },
  earlyReleaseDecision: { type: String, enum: ["Pending", "Approved", "Declined"], default: "Pending" },
  decisionBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  decisionAt: { type: Date }
}, { _id: false })

const offboardingSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  employeeSnapshot: {
    name: { type: String, required: true },
    employeeId: { type: String, default: "" },
    email: { type: String, required: true },
    department: { type: String, default: "" },
    designation: { type: String, default: "" },
    employmentType: { type: String, default: "" },
    joiningDate: { type: Date }
  },
  reportingManager: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  exitType: { type: String, enum: EXIT_TYPES, required: true },
  reason: { type: String, enum: RESIGNATION_REASONS, required: true },
  remarks: { type: String, trim: true, maxlength: 2000, default: "" },
  resignationDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  status: { type: String, enum: OFFBOARDING_STATUSES, default: "Draft", index: true },
  active: { type: Boolean, default: true, index: true },
  notice: { type: noticeSchema, default: () => ({}) },
  handoverInformation: { type: String, trim: true, maxlength: 5000, default: "" },
  resignationLetterFile: { type: mongoose.Schema.Types.ObjectId, ref: "ExitFile" },
  managerDecision: {
    status: { type: String, enum: ["Pending", "Approved", "Changes Requested", "Declined"], default: "Pending" },
    comments: { type: String, trim: true, maxlength: 2000, default: "" },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    decidedAt: { type: Date }
  },
  managerReviewBypass: {
    reason: { type: String, trim: true, maxlength: 2000, default: "" },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    decidedAt: { type: Date }
  },
  hrDecision: {
    status: { type: String, enum: ["Pending", "Approved", "Changes Requested", "Declined"], default: "Pending" },
    comments: { type: String, trim: true, maxlength: 2000, default: "" },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    decidedAt: { type: Date }
  },
  requestedWithdrawal: {
    reason: { type: String, trim: true, maxlength: 1000, default: "" },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    requestedAt: { type: Date },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    decisionAt: { type: Date },
    decision: { type: String, enum: ["Approved", "Declined"] }
  },
  statusBeforeWithdrawal: { type: String, enum: OFFBOARDING_STATUSES },
  confirmedExitDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
  completedAt: { type: Date },
  accountDeactivatedAt: { type: Date },
  accountDeactivatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  alumni: {
    eligibleForRehire: { type: Boolean },
    rehireDecisionBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    rehireDecisionAt: { type: Date },
    privateNotes: { type: String, trim: true, maxlength: 2000, default: "" }
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  history: { type: [historySchema], default: [] }
}, { timestamps: true })

offboardingSchema.index({ employee: 1, active: 1 }, {
  unique: true,
  partialFilterExpression: { active: true }
})
offboardingSchema.index({ status: 1, "notice.confirmedLastWorkingDate": 1 })
offboardingSchema.index({ reportingManager: 1, status: 1 })
offboardingSchema.index({ createdAt: -1 })

module.exports = mongoose.models.Offboarding || mongoose.model("Offboarding", offboardingSchema)
