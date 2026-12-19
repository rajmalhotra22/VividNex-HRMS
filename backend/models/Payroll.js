const mongoose = require("mongoose")

const moneyField = {
  type: Number,
  default: 0,
  min: 0
}

const payrollSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    employeeId: {
      type: String,
      required: true
    },

    employeeName: {
      type: String,
      required: true
    },

    department: {
      type: String,
      default: "Unassigned"
    },

    designation: {
      type: String,
      default: ""
    },

    month: {
      type: String,
      required: true,
      match: /^\d{4}-(0[1-9]|1[0-2])$/
    },

    basicSalary: moneyField,

    hra: moneyField,

    medicalAllowance: moneyField,

    travelAllowance: moneyField,

    specialAllowance: moneyField,

    bonus: moneyField,

    incentives: moneyField,

    pf: moneyField,

    esi: moneyField,

    tds: moneyField,

    lossOfPay: moneyField,

    otherDeductions: moneyField,

    grossSalary: moneyField,

    totalAllowances: moneyField,

    totalDeductions: moneyField,

    netSalary: moneyField,
    overtimePay: moneyField,
    arrears: moneyField,
    professionalTax: moneyField,
    reimbursementPaise: { type: Number, min: 0, default: 0 },
    reviewRequired: Boolean,
    approvedAt: Date,
    approvedBy: {type:mongoose.Schema.Types.ObjectId, ref:"User"},
    lastEditor: {type:mongoose.Schema.Types.ObjectId, ref:"User"},

    status: {
      type: String,
      enum: ["Pending", "Paid"],
      default: "Pending"
    },

    paymentDate: {
      type: Date,
      default: null
    },

    paymentMode: {
      type: String,
      enum: [
        "Bank Transfer",
        "UPI",
        "Cheque",
        "Cash",
        ""
      ],
      default: ""
    },

    transactionReference: {
      type: String,
      default: "",
      maxlength: 100
    },

    remarks: {
      type: String,
      default: "",
      maxlength: 500
    },

    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    auditLog: [
      {
        action: {
          type: String,
          required: true
        },

        performedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true
        },

        timestamp: {
          type: Date,
          default: Date.now
        },

        priorAmounts: Object,
        revisedAmounts: Object,
        netSalary: {
          type: Number
        }
      }
    ]
  },
  {
    timestamps: true
  }
)

payrollSchema.index(
  {
    employee: 1,
    month: 1
  },
  {
    unique: true
  }
)

module.exports = mongoose.model(
  "Payroll",
  payrollSchema
)