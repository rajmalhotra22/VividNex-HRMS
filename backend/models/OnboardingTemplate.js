const mongoose = require("mongoose")

const onboardingTemplateSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  department: { type: String, trim: true, maxlength: 100, default: "" },
  designation: { type: String, trim: true, maxlength: 120, default: "" },
  active: { type: Boolean, default: true },
  officeLocation: { type: String, trim: true, maxlength: 160, default: "" },
  probationDurationDays: { type: Number, min: 1, max: 730, default: 90 },
  collectBankDetails: { type: Boolean, default: false },
  requiredDocuments: [{
    category: { type: String, trim: true, maxlength: 100, required: true },
    required: { type: Boolean, default: true }
  }],
  policies: [{
    policy: { type: mongoose.Schema.Types.ObjectId, ref: "CompanyPolicy", required: true },
    required: { type: Boolean, default: true }
  }],
  trainingCourses: [{
    course: { type: mongoose.Schema.Types.ObjectId, ref: "LearningCourse", required: true },
    mandatory: { type: Boolean, default: true },
    dueInDays: { type: Number, min: 1, max: 730, default: 30 }
  }],
  checklistTasks: [{
    title: { type: String, trim: true, maxlength: 160, required: true },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    category: { type: String, enum: ["HR", "IT", "Administration", "Manager", "Employee"], required: true },
    assignedRole: { type: String, trim: true, maxlength: 40, default: "" },
    dueInDays: { type: Number, min: 0, max: 730, default: 7 },
    priority: { type: String, enum: ["Low", "Medium", "High", "Urgent"], default: "Medium" },
    mandatory: { type: Boolean, default: true }
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true })

onboardingTemplateSchema.index({ active: 1, department: 1, designation: 1 })
onboardingTemplateSchema.index({ department: 1, designation: 1 }, {
  unique: true,
  partialFilterExpression: { active: true }
})

module.exports = mongoose.model("OnboardingTemplate", onboardingTemplateSchema)
