const mongoose = require("mongoose")

const documentRetentionPolicySchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
    unique: true,
    enum: [
      "Personal",
      "Employment",
      "Education",
      "Experience",
      "Salary Slip",
      "Offer Letter",
      "Joining Letter",
      "Relieving Letter",
      "Company Policy",
      "Training Certificate",
      "Contract",
      "Department Document",
      "Other"
    ]
  },
  retentionDays: { type: Number, min: 1, max: 36500, required: true },
  active: { type: Boolean, default: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true })

module.exports = mongoose.models.DocumentRetentionPolicy ||
  mongoose.model("DocumentRetentionPolicy", documentRetentionPolicySchema)
