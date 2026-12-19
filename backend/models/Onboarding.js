const mongoose = require("mongoose")
const crypto = require("node:crypto")

const addressSchema = new mongoose.Schema({
  line1: { type: String, trim: true, maxlength: 180, default: "" },
  line2: { type: String, trim: true, maxlength: 180, default: "" },
  city: { type: String, trim: true, maxlength: 100, default: "" },
  state: { type: String, trim: true, maxlength: 100, default: "" },
  country: { type: String, trim: true, maxlength: 100, default: "" },
  postalCode: { type: String, trim: true, maxlength: 20, default: "" }
}, { _id: false })

const historySchema = new mongoose.Schema({
  status: { type: String, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  note: { type: String, trim: true, maxlength: 300, default: "" },
  createdAt: { type: Date, default: Date.now }
}, { _id: false })

const activitySchema = new mongoose.Schema({
  type: { type: String, required: true, maxlength: 60 },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, trim: true, maxlength: 50, default: "" },
  remarks: { type: String, trim: true, maxlength: 240, default: "" },
  createdAt: { type: Date, default: Date.now }
}, { _id: false })

const educationSchema = new mongoose.Schema({
  qualification: { type: String, trim: true, maxlength: 120, default: "" },
  institution: { type: String, trim: true, maxlength: 180, default: "" },
  university: { type: String, trim: true, maxlength: 180, default: "" },
  specialization: { type: String, trim: true, maxlength: 120, default: "" },
  passingYear: { type: Number, min: 1900, max: 2200, default: null },
  grade: { type: String, trim: true, maxlength: 40, default: "" }
}, { _id: true })

const employmentSchema = new mongoose.Schema({
  companyName: { type: String, trim: true, maxlength: 180, default: "" },
  designation: { type: String, trim: true, maxlength: 120, default: "" },
  joiningDate: { type: Date, default: null },
  leavingDate: { type: Date, default: null },
  experienceYears: { type: Number, min: 0, max: 80, default: 0 },
  responsibilities: { type: String, trim: true, maxlength: 3000, default: "" }
}, { _id: true })

const initialGoalSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  dueDate: { type: Date, required: true },
  status: { type: String, enum: ["Pending", "In Progress", "Completed"], default: "Pending" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null }
}, { _id: true })

const managerFeedbackSchema = new mongoose.Schema({
  manager: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  feedback: { type: String, required: true, trim: true, maxlength: 3000 },
  createdAt: { type: Date, default: Date.now }
}, { _id: true })

const emergencyContactSchema = new mongoose.Schema({
  name: { type: String, trim: true, maxlength: 100, default: "" },
  relationship: { type: String, trim: true, maxlength: 60, default: "" },
  phone: { type: String, trim: true, maxlength: 25, default: "" },
  alternatePhone: { type: String, trim: true, maxlength: 25, default: "" }
}, { _id: true })

const onboardingSchema = new mongoose.Schema({
  onboardingNumber: {
    type: String,
    default: () => `ONB-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
    unique: true,
    immutable: true
  },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  startedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  recruitmentApplication: { type: mongoose.Schema.Types.ObjectId, ref: "RecruitmentApplication", default: null },
  recruitmentOffer: { type: mongoose.Schema.Types.ObjectId, ref: "RecruitmentOffer", default: null },
  template: { type: mongoose.Schema.Types.ObjectId, ref: "OnboardingTemplate", default: null },
  templateSnapshot: {
    requiredDocuments: [{ category: String, required: Boolean }],
    requiredPolicies: [{
      policy: { type: mongoose.Schema.Types.ObjectId, ref: "CompanyPolicy" },
      version: Number,
      required: Boolean
    }],
    trainingCourses: [{
      course: { type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse" },
      mandatory: Boolean,
      dueInDays: Number
    }],
    checklistTasks: [{
      title: String,
      description: String,
      category: String,
      assignedRole: String,
      dueInDays: Number,
      priority: String,
      mandatory: Boolean
    }],
    collectBankDetails: { type: Boolean, default: false },
    probationDurationDays: { type: Number, default: 90 },
    officeLocation: { type: String, trim: true, maxlength: 160, default: "" }
  },
  status: {
    type: String,
    enum: ["Draft", "Invited", "In Progress", "Submitted", "Under Verification", "Changes Requested", "Pending Final Approval", "Completed", "Cancelled"],
    default: "Invited"
  },
  active: { type: Boolean, default: true },
  joiningDate: { type: Date, required: true },
  department: { type: String, trim: true, required: true, maxlength: 100 },
  designation: { type: String, trim: true, required: true, maxlength: 120 },
  reportingManager: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  departmentHead: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  mentor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  onboardingCoordinator: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  hrRepresentative: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  officeLocation: { type: String, trim: true, maxlength: 160, default: "" },
  profile: {
    personalEmail: { type: String, lowercase: true, trim: true, maxlength: 254, default: "" },
    mobile: { type: String, trim: true, maxlength: 25, default: "" },
    alternatePhone: { type: String, trim: true, maxlength: 25, default: "" },
    gender: { type: String, default: "" },
    bloodGroup: { type: String, default: "" },
    dateOfBirth: { type: Date, default: null },
    currentAddress: { type: addressSchema, default: () => ({}) },
    permanentAddress: { type: addressSchema, default: () => ({}) },
    sameAsCurrentAddress: { type: Boolean, default: false },
    emergencyContacts: { type: [emergencyContactSchema], default: [] },
    education: { type: [educationSchema], default: [] },
    previousEmployment: { type: [employmentSchema], default: [] },
    noPreviousEmployment: { type: Boolean, default: false },
    submittedAt: { type: Date, default: null }
  },
  initialGoals: { type: [initialGoalSchema], default: [] },
  managerFeedback: { type: [managerFeedbackSchema], default: [] },
  statusHistory: { type: [historySchema], default: [] },
  activity: { type: [activitySchema], default: [] },
  finalApproval: {
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedAt: { type: Date, default: null },
    note: { type: String, trim: true, maxlength: 500, default: "" }
  },
  completedAt: { type: Date, default: null },
  cancelledAt: { type: Date, default: null }
}, { timestamps: true })

onboardingSchema.index({ employee: 1, active: 1 }, {
  unique: true,
  partialFilterExpression: { active: true }
})
onboardingSchema.index({ status: 1, joiningDate: 1, department: 1 })
onboardingSchema.index({ reportingManager: 1, status: 1, joiningDate: 1 })

module.exports = mongoose.model("Onboarding", onboardingSchema)
