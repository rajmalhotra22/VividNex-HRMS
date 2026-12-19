const mongoose = require("mongoose")

const transferItemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 3000, default: "" },
  knowledgeArea: { type: String, trim: true, maxlength: 120, default: "" },
  receivingEmployee: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  dueDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
  status: { type: String, enum: ["Pending", "In Progress", "Completed", "Accepted"], default: "Pending" },
  completionNotes: { type: String, trim: true, maxlength: 2000, default: "" },
  documentFiles: [{ type: mongoose.Schema.Types.ObjectId, ref: "ExitFile" }],
  taskReassignments: [{
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true },
    previousAssignee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    newAssignee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    approvedAt: { type: Date, default: Date.now }
  }],
  history: [{
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true, trim: true, maxlength: 120 },
    comments: { type: String, trim: true, maxlength: 1000, default: "" },
    createdAt: { type: Date, default: Date.now }
  }]
}, { _id: true })

const knowledgeTransferSchema = new mongoose.Schema({
  offboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Offboarding", required: true, unique: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  items: { type: [transferItemSchema], default: [] },
  employeeAcknowledgedAt: { type: Date },
  managerAcceptedAt: { type: Date },
  managerAcceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true })

module.exports = mongoose.models.KnowledgeTransfer ||
  mongoose.model("KnowledgeTransfer", knowledgeTransferSchema)
