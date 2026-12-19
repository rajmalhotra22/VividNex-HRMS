const mongoose = require("mongoose")

const successorSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    readiness: {
      type: String,
      enum: ["Ready Now", "1-2 Years", "3-5 Years"],
      required: true
    },
    strengths: { type: String, trim: true, default: "", maxlength: 1000 },
    developmentNeeds: { type: String, trim: true, default: "", maxlength: 1000 }
  },
  { _id: false }
)

const performanceSuccessionPlanSchema = new mongoose.Schema(
  {
    department: { type: String, required: true, trim: true, maxlength: 80 },
    roleTitle: { type: String, required: true, trim: true, maxlength: 120 },
    incumbent: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    criticality: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
    successors: { type: [successorSchema], default: [] },
    status: { type: String, enum: ["Active", "Archived"], default: "Active" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    history: [{
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      action: { type: String, required: true, maxlength: 200 },
      changedAt: { type: Date, default: Date.now }
    }]
  },
  { timestamps: true }
)

performanceSuccessionPlanSchema.index({ department: 1, status: 1 })

module.exports = mongoose.model("PerformanceSuccessionPlan", performanceSuccessionPlanSchema)
