const mongoose = require("mongoose")

const performanceFeedbackSchema = new mongoose.Schema(
  {
    cycle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PerformanceCycle",
      required: true
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    respondent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      select: false
    },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, trim: true, required: true, maxlength: 2000 }
  },
  { timestamps: true }
)

performanceFeedbackSchema.index(
  { cycle: 1, recipient: 1, respondent: 1 },
  { unique: true }
)
performanceFeedbackSchema.index({ cycle: 1, recipient: 1 })

module.exports = mongoose.model("PerformanceFeedback", performanceFeedbackSchema)
