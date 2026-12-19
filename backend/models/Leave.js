const mongoose = require("mongoose")

const leaveSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    leaveType: {
      type: String,
      maxlength: 60,
      required: true
    },

    startDate: {
      type: String,
      required: true
    },

    endDate: {
      type: String,
      required: true
    },

    workingDates: {
      type: [String],
      required: true
    },

    portion: {type:String, enum:["Full","Morning","Afternoon"], default:"Full"},

    totalDays: {
      type: Number,
      required: true,
      min: 0.5
    },

    year: {
      type: Number,
      required: true
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Manager Approved",
        "Approved",
        "Rejected",
        "Cancelled"
      ],
      default: "Pending"
    },

    assignedManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    managerApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    reviewedAt: {
      type: Date,
      default: null
    },

    reviewComment: {
      type: String,
      default: "",
      maxlength: 500
    },

    cancelledAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
)

leaveSchema.index({
  employee: 1,
  year: 1,
  status: 1
})

module.exports = mongoose.model(
  "Leave",
  leaveSchema
)