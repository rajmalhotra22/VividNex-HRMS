const mongoose = require("mongoose")

const interviewSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecruitmentApplication",
      required: true
    },
    startsAt: {
      type: Date,
      required: true
    },
    endsAt: {
      type: Date,
      required: true
    },
    durationMinutes: {
      type: Number,
      min: 15,
      max: 480,
      default: 60
    },
    interviewers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }],
    round: {
      type: String,
      enum: ["Technical Round", "HR Round", "Managerial Round"],
      required: true
    },
    mode: {
      type: String,
      enum: ["Online", "Offline"],
      default: "Online"
    },
    meetingLink: {
      type: String,
      default: "",
      maxlength: 500
    },
    location: {
      type: String,
      default: "",
      maxlength: 200
    },
    notes: {
      type: String,
      default: "",
      maxlength: 3000
    },
    feedback: {
      type: String,
      default: "",
      maxlength: 5000
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    status: {
      type: String,
      enum: ["Scheduled", "Completed", "Cancelled"],
      default: "Scheduled"
    },
    cancelledAt: {
      type: Date,
      default: null
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
)

interviewSchema.index({ startsAt: 1, status: 1 })
interviewSchema.index({ interviewers: 1, startsAt: 1 })

module.exports = mongoose.model("RecruitmentInterview", interviewSchema)
