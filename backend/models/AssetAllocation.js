const mongoose = require("mongoose")

const assetAllocationSchema = new mongoose.Schema({
  assetId: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 80 },
  assetName: { type: String, required: true, trim: true, maxlength: 120 },
  category: {
    type: String,
    enum: ["Laptop", "Desktop", "Mobile Phone", "Monitor", "Keyboard", "Mouse", "Headphones", "Employee ID Card", "Access Card", "Other Equipment"],
    required: true
  },
  vendor: {type:String, maxlength:120},
  location: {type:String, maxlength:120},
  purchaseDate: Date,
  warranty: Date,
  inventoryDepartment: String,
  serialNumber: { type: String, trim: true, maxlength: 100, default: "" },
  brand: { type: String, trim: true, maxlength: 100, default: "" },
  model: { type: String, trim: true, maxlength: 100, default: "" },
  condition: { type: String, enum: ["New", "Good", "Fair", "Needs Repair"], default: "Good" },
  status: { type: String, enum: ["Requested", "Approved", "Allocated", "Acknowledged", "Returned", "Available", "Maintenance", "Damaged", "Lost", "Retired"], default: "Requested" },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  onboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Onboarding", default: null },
  allocatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  allocationDate: { type: Date, default: null },
  requiredAcknowledgement: { type: Boolean, default: true },
  mandatory: { type: Boolean, default: true },
  acknowledgedAt: { type: Date, default: null },
  exitReturn: {
    offboarding: { type: mongoose.Schema.Types.ObjectId, ref: "Offboarding", default: null },
    returnedAt: { type: Date, default: null },
    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    conditionAtReturn: { type: String, enum: ["New", "Good", "Fair", "Needs Repair", "Damaged", "Missing"] },
    remarks: { type: String, trim: true, maxlength: 1000, default: "" },
    evidenceFiles: [{ type: mongoose.Schema.Types.ObjectId, ref: "ExitFile" }]
  },
  remarks: { type: String, trim: true, maxlength: 1000, default: "" },
  active: { type: Boolean, default: true },
  history: [{
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    status: { type: String, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    remarks: { type: String, trim: true, maxlength: 300, default: "" },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true, optimisticConcurrency: true })

assetAllocationSchema.index({ employee:  1, status: 1 })
assetAllocationSchema.index({ onboarding: 1, status: 1 })
assetAllocationSchema.index({ "exitReturn.offboarding": 1, status: 1 })

module.exports = mongoose.models.AssetAllocation || mongoose.model("AssetAllocation", assetAllocationSchema)
