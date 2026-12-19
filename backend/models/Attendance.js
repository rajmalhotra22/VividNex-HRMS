const mongoose = require("mongoose")

const attendanceSchema = new mongoose.Schema(
  {
    roster: { type: mongoose.Schema.Types.ObjectId, ref: "Roster" },
    halfLeave: {type:String,enum:["Morning","Afternoon"]},
    workMode: {type:String,enum:["Office","WFH","Field"],default:"Office"},
    holiday: Boolean,
    scheduledEnd: Date,
    overtimeThreshold: Number,
    overtimeMinutes: Number,
    earlyMinutes: Number,
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    date: {
      type: String,
      required: true
    },

    checkIn: {
      type: Date,
      default: null,
      required: function () {
        return !["On Leave", "Absent"].includes(
          this.status
        )
      }
    },

    checkOut: {
      type: Date,
      default: null
    },

    breakStart: {
      type: Date,
      default: null
    },

    breakSeconds: {
      type: Number,
      default: 0,
      min: 0
    },

    workingSeconds: {
      type: Number,
      default: 0,
      min: 0
    },

    status: {
      type: String,
      enum: [
        "Working",
        "On Break",
        "Present",
        "Half Day",
        "Absent",
        "On Leave"
      ],
      default: "Working"
    },

    isLate: {
      type: Boolean,
      default: false
    },

    lateMinutes: {
      type: Number,
      default: 0
    },

    isOpen: {
      type: Boolean,
      default: true
    },

    leaveRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Leave",
      default: null
    },

    remarks: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
)

attendanceSchema.index(
  {
    employee: 1,
    date: 1
  },
  {
    unique: true
  }
)

attendanceSchema.index(
  {
    employee: 1
  },
  {
    unique: true,
    partialFilterExpression: {
      isOpen: true
    }
  }
)

module.exports = mongoose.model(
  "Attendance",
  attendanceSchema
)