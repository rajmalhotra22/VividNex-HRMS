const mongoose = require("mongoose")

const noticeRuleSchema = new mongoose.Schema({
  department: { type: String, trim: true, default: "" },
  employmentType: { type: String, trim: true, default: "" },
  probation: { type: Boolean, default: null },
  noticeDays: { type: Number, min: 1, max: 730, required: true },
  calendarType: { type: String, enum: ["Calendar Days", "Working Days"], required: true },
  countStartDate: { type: Boolean, required: true },
  nonWorkingWeekdays: [{ type: Number, min: 0, max: 6 }],
  holidayDates: [{ type: String, match: /^\d{4}-\d{2}-\d{2}$/ }],
  active: { type: Boolean, default: true }
}, { _id: true })

const clearanceTemplateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  department: { type: String, required: true, trim: true, maxlength: 100 },
  responsibleRole: { type: String, enum: ["HR", "Manager", "Admin"], required: true },
  exitTypes: [{ type: String }],
  dueOffsetDays: { type: Number, min: 0, max: 365, default: 0 },
  required: { type: Boolean, default: true },
  active: { type: Boolean, default: true }
}, { _id: true })

const interviewQuestionSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true, maxlength: 500 },
  category: { type: String, trim: true, maxlength: 100, default: "General" },
  required: { type: Boolean, default: false },
  active: { type: Boolean, default: true }
}, { _id: true })

const offboardingConfigSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: "default" },
  noticeRules: { type: [noticeRuleSchema], default: [] },
  clearanceTemplates: { type: [clearanceTemplateSchema], default: [] },
  exitInterviewQuestions: { type: [interviewQuestionSchema], default: [] },
  documentRetentionYears: { type: Number, min: 1, max: 20 },
  holidaysLastConfiguredAt: { type: Date },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true })

module.exports = mongoose.models.OffboardingConfig ||
  mongoose.model("OffboardingConfig", offboardingConfigSchema)
