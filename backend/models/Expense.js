const { define, ref, attachment } = require("../services/workspace")
module.exports = define(
  "Expense",
  {
    employee: ref,
    employeeId: String,
    department: String,
    kind: { type: String, enum: ["Expense", "Travel", "Advance"], required: true },
    category: String,
    date: String,
    paise: Number,
    currency: { type: String, default: "INR" },
    purpose: String,
    center: String,
    file: attachment,
    receipts: [attachment],
    payrollMonth: String,
    fingerprint: String,
    reservation: { type: String, unique: true, sparse: true, select: false },
    duplicate: Boolean,
    status: { type: String, default: "Draft" },
    manager: ref,
    reference: String,
    payroll: { type: require("mongoose").Schema.Types.ObjectId, ref: "Payroll" },
    history: [{ action: String, note: String, author: String, at: { type: Date, default: Date.now } }],
  },
  (schema) => {
    schema.index({ employee: 1, date: 1 })
    schema.index({ fingerprint: 1 }, { unique: true, partialFilterExpression: { status: "Reimbursed" } })
    schema.index({ reference: 1 }, { unique: true, sparse: true })
  },
)
