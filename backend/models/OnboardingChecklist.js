const mongoose = require("mongoose")

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  category: { type: String, enum: ["HR", "IT", "Administration", "Manager", "Employee"], required: true },
  assignedRole: { type: String, trim: true, maxlength: 40, default: "" },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  dueDate: { type: Date, default: null },
  priority: { type: String, enum: ["Low", "Medium", "High", "Urgent"], default: "Medium" },
  status: { type: String, enum: ["Pending", "In Progress", "Completed", "Blocked", "Not Applicable"], default: "Pending" },
  mandatory: { type: Boolean, default: true },
  completedAt: { type: Date, default: null },
  completionReason: { type: String, trim: true, maxlength: 500, default: "" },
  comments: { type: String, trim: true, maxlength: 2000, default: "" },
  linkedTask: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
  supportingDocuments: [{ type: mongoose.Schema.Types.ObjectId, ref: "EmployeeDocument" }],
  history: [{
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    note: { type: String, trim: true, maxlength: 300, default: "" },
    createdAt: { type: Date, default: Date.now }
  }]
}, { _id: true })

const onboardingChecklistSchema = new mongoose.Schema({
  onboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Onboarding", required: true, unique: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  tasks: { type: [taskSchema], default: [] }
}, { timestamps: true })

onboardingChecklistSchema.index({ employee: 1 })
onboardingChecklistSchema.index({ "tasks.assignedTo": 1, "tasks.status": 1 })

module.exports = mongoose.model("OnboardingChecklist", onboardingChecklistSchema)
