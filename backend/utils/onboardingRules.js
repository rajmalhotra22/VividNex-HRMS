const ONBOARDING_STATUSES = [
  "Draft",
  "Invited",
  "In Progress",
  "Submitted",
  "Under Verification",
  "Changes Requested",
  "Pending Final Approval",
  "Completed",
  "Cancelled"
]

const STATUS_TRANSITIONS = {
  Draft: ["Invited", "Cancelled"],
  Invited: ["In Progress", "Cancelled"],
  "In Progress": ["Submitted", "Cancelled"],
  Submitted: ["Under Verification", "Changes Requested", "Cancelled"],
  "Under Verification": ["Changes Requested", "Pending Final Approval", "Cancelled"],
  "Changes Requested": ["In Progress", "Submitted", "Cancelled"],
  "Pending Final Approval": ["Completed", "Changes Requested", "Cancelled"],
  Completed: [],
  Cancelled: []
}

const CHECKLIST_STATUSES = [
  "Pending",
  "In Progress",
  "Completed",
  "Blocked",
  "Not Applicable"
]

const ASSET_CATEGORIES = [
  "Laptop",
  "Desktop",
  "Mobile Phone",
  "Monitor",
  "Keyboard",
  "Mouse",
  "Headphones",
  "Employee ID Card",
  "Access Card",
  "Other Equipment"
]

function isValidEmail(value) {
  return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

function isValidPhone(value, optional = false) {
  if (optional && !value) return true
  return typeof value === "string" && /^\+?[0-9][0-9\s()-]{7,19}$/.test(value.trim())
}

function validateAddress(address) {
  if (!address || typeof address !== "object") return false
  return ["line1", "city", "state", "country", "postalCode"].every((key) =>
    typeof address[key] === "string" && address[key].trim().length > 0
  )
}

function validateJoiningProfile(input) {
  if (!input || typeof input !== "object") return "Joining details are required"
  const { personalEmail, mobile, alternatePhone, gender, bloodGroup, dateOfBirth } = input

  if (!isValidEmail(personalEmail)) return "Enter a valid personal email address"
  if (!isValidPhone(mobile)) return "Enter a valid mobile number"
  if (!isValidPhone(alternatePhone, true)) return "Enter a valid alternate contact number"
  if (gender && !["Male", "Female", "Non-binary", "Prefer not to say"].includes(gender)) {
    return "Choose a valid gender option"
  }
  if (bloodGroup && !["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(bloodGroup)) {
    return "Choose a valid blood group"
  }
  if (dateOfBirth) {
    const date = new Date(dateOfBirth)
    if (!Number.isFinite(date.getTime()) || date >= new Date()) return "Enter a valid date of birth"
  }
  if (!validateAddress(input.currentAddress)) return "Complete the current address"
  if (!input.sameAsCurrentAddress && !validateAddress(input.permanentAddress)) {
    return "Complete the permanent address or mark it the same as your current address"
  }
  if (!Array.isArray(input.emergencyContacts) || input.emergencyContacts.length < 1) {
    return "Add at least one emergency contact"
  }
  if (input.emergencyContacts.some((contact) =>
    !contact || typeof contact.name !== "string" || !contact.name.trim() ||
    typeof contact.relationship !== "string" || !contact.relationship.trim() ||
    !isValidPhone(contact.phone) || !isValidPhone(contact.alternatePhone, true)
  )) return "Enter valid emergency contact details"

  if (!Array.isArray(input.education) || !input.education.length || input.education.length > 20) {
    return "Add at least one education record"
  }
  if (input.education.some((item) =>
    !item || typeof item.qualification !== "string" || !item.qualification.trim() ||
    (item.passingYear && (!Number.isInteger(Number(item.passingYear)) ||
      Number(item.passingYear) < 1900 || Number(item.passingYear) > new Date().getFullYear() + 10))
  )) return "Enter valid education details"

  if (!Array.isArray(input.previousEmployment) || input.previousEmployment.length > 20) {
    return "Previous employment records are invalid"
  }
  if (input.previousEmployment.some((item) => {
    const start = new Date(item?.joiningDate)
    const end = item?.leavingDate ? new Date(item.leavingDate) : null
    return !item || typeof item.companyName !== "string" || !item.companyName.trim() ||
      typeof item.designation !== "string" || !item.designation.trim() || !Number.isFinite(start.getTime()) ||
      (end && (!Number.isFinite(end.getTime()) || end < start))
  })) return "Enter valid previous employment details"
  if (typeof input.noPreviousEmployment !== "boolean") return "Confirm whether you have previous employment"
  if (input.noPreviousEmployment && input.previousEmployment.length) {
    return "Remove previous employment records or mark previous employment as applicable"
  }
  if (!input.noPreviousEmployment && !input.previousEmployment.length) {
    return "Add previous employment details or indicate that there is no previous employment"
  }

  return null
}

function validateBankDetails(input) {
  if (!input || typeof input !== "object") return "Bank details are required"
  const accountNumber = String(input.accountNumber || "").replace(/\s/g, "")
  const confirmation = String(input.confirmAccountNumber || "").replace(/\s/g, "")
  if (!/^[0-9]{6,34}$/.test(accountNumber)) return "Enter a valid account number"
  if (accountNumber !== confirmation) return "Account numbers do not match"
  if (typeof input.accountHolderName !== "string" || !input.accountHolderName.trim()) {
    return "Account holder name is required"
  }
  if (typeof input.bankName !== "string" || !input.bankName.trim()) return "Bank name is required"
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(String(input.ifscCode || "").trim().toUpperCase())) {
    return "Enter a valid IFSC code"
  }
  if (!["Savings", "Current", "Salary"].includes(input.accountType)) return "Choose a valid account type"
  if (input.branchName && String(input.branchName).length > 120) return "Branch name is too long"
  return null
}

function validateAssetAllocation(input) {
  if (!input || typeof input !== "object") return "Asset details are required"
  if (typeof input.assetId !== "string" || !input.assetId.trim() || input.assetId.trim().length > 80) {
    return "Enter a valid unique asset ID"
  }
  if (typeof input.assetName !== "string" || !input.assetName.trim() || input.assetName.trim().length > 120) {
    return "Enter a valid asset name"
  }
  if (!ASSET_CATEGORIES.includes(input.category)) return "Choose a valid asset category"
  if (input.serialNumber && String(input.serialNumber).length > 100) return "Serial number is too long"
  if (input.condition && !["New", "Good", "Fair", "Needs Repair"].includes(input.condition)) {
    return "Choose a valid asset condition"
  }
  return null
}

function canTransitionOnboarding(from, to) {
  return Boolean(STATUS_TRANSITIONS[from]?.includes(to))
}

function validateChecklistStatus({ status, isMandatory, actorRole, reason = "" }) {
  if (!CHECKLIST_STATUSES.includes(status)) return "Choose a valid checklist status"
  if (status === "Not Applicable" && isMandatory) {
    if (!["Admin", "HR"].includes(actorRole)) return "Only HR or Admin can waive a mandatory task"
    if (typeof reason !== "string" || reason.trim().length < 8) {
      return "A documented reason is required to waive a mandatory task"
    }
  }
  return null
}

function calculateOnboardingProgress(onboarding, requirements = {}) {
  const profile = onboarding?.profile || {}
  const documents = requirements.documents || []
  const policies = requirements.policies || []
  const checklist = requirements.checklist || []
  const training = requirements.training || []
  const assets = requirements.assets || []
  const bankRequired = Boolean(requirements.bankRequired)
  const steps = [
    true,
    Boolean(profile.personalEmail && profile.mobile),
    validateAddress(profile.currentAddress),
    Array.isArray(profile.emergencyContacts) && profile.emergencyContacts.length > 0,
    Array.isArray(profile.education) && profile.education.length > 0,
    profile.noPreviousEmployment === true ||
      (Array.isArray(profile.previousEmployment) && profile.previousEmployment.length > 0),
    !bankRequired || requirements.bankSubmitted === true,
    documents.filter((document) => document.required).every((document) => document.verified),
    policies.filter((policy) => policy.required).every((policy) => policy.acknowledged),
    assets.filter((asset) => asset.required).every((asset) => asset.acknowledged),
    training.filter((course) => course.mandatory).every((course) => course.completed),
    onboarding?.status === "Completed"
  ]
  const completedSteps = steps.filter(Boolean).length
  return Math.round((completedSteps / steps.length) * 100)
}

function validateOnboardingCompletion(requirements = {}) {
  const missing = []
  if (!requirements.profileSubmitted) missing.push("required personal details")
  if (requirements.bankRequired && !requirements.bankVerified) missing.push("verified bank details")
  if ((requirements.documents || []).some((document) => document.required && !document.verified)) {
    missing.push("required verified documents")
  }
  if ((requirements.checklist || []).some((task) =>
    task.mandatory && !["Completed", "Not Applicable"].includes(task.status)
  )) missing.push("mandatory checklist tasks")
  if ((requirements.policies || []).some((policy) => policy.required && !policy.acknowledged)) {
    missing.push("mandatory policy acknowledgements")
  }
  if ((requirements.training || []).some((course) => course.mandatory && !course.completed)) {
    missing.push("mandatory training")
  }
  if ((requirements.assets || []).some((asset) => asset.required && !asset.acknowledged)) {
    missing.push("mandatory asset acknowledgements")
  }
  if (!requirements.finalApproval) missing.push("authorized HR final approval")
  return missing
}

function sanitizeManagerRequirements(requirements = {}, checklistTasks = [], managerId) {
  const safe = { ...requirements }
  safe.documents = []
  safe.policies = []
  safe.assets = []
  safe.bankRequired = false
  safe.bankSubmitted = false
  safe.bankVerified = false
  safe.checklist = checklistTasks
    .filter((task) => String(task.assignedTo) === String(managerId))
    .map((task) => ({ _id: task._id, mandatory: task.mandatory, status: task.status }))
  return safe
}

function calculateProbationEndDate(startDate, durationDays) {
  const start = new Date(startDate)
  if (!Number.isFinite(start.getTime()) || !Number.isInteger(durationDays) ||
      durationDays < 1 || durationDays > 730) return null
  start.setUTCDate(start.getUTCDate() + durationDays)
  return start
}

module.exports = {
  ONBOARDING_STATUSES,
  ASSET_CATEGORIES,
  CHECKLIST_STATUSES,
  canTransitionOnboarding,
  calculateOnboardingProgress,
  calculateProbationEndDate,
  validateBankDetails,
  validateAssetAllocation,
  validateChecklistStatus,
  validateJoiningProfile,
  validateOnboardingCompletion,
  sanitizeManagerRequirements
}
