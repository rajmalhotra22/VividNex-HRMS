const { define, attachment, ref } = require("../services/workspace")
const Ticket = define(
  "Ticket",
  {
    code: { type: String, unique: true },
    employee: ref,
    agent: ref,
    agentCode: String,
    category: { type: String, enum: ["HR", "IT", "Payroll", "Confidential", "Other"], required: true },
    priority: { type: String, enum: ["Normal", "High", "Urgent"], required: true },
    description: String,
    file: attachment,
    status: { type: String, default: "Open" },
    due: Date,
    resolved: Date,
    rating: Number,
    history: [
      {
        action: String,
        note: String,
        author: String,
        internal: Boolean,
        at: { type: Date, default: Date.now },
      },
    ],
  },
  (schema) => schema.index({ employee: 1, updatedAt: -1 }),
)
const Article = define("Article", { title: String, body: String, archivedAt: Date, archivedBy: ref })
const ServiceLevel = define("ServiceLevel", {
  priority: { type: String, unique: true, enum: ["Normal", "High", "Urgent"], required: true },
  hours: Number,
})
module.exports = { Ticket, Article, ServiceLevel }
