const DOCUMENT_CATEGORIES = [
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

const SENSITIVE_CATEGORIES = new Set([
  "Salary Slip",
  "Offer Letter",
  "Joining Letter",
  "Relieving Letter",
  "Contract"
])

function isSensitiveCategory(category) {
  return SENSITIVE_CATEGORIES.has(category)
}

function canReadDocument(user, document) {
  if (!user || !document) return false
  if (["Admin", "HR"].includes(user.role)) return true

  const userId = String(user._id)
  const ownerId = document.employee ? String(document.employee._id || document.employee) : ""
  if (ownerId && ownerId === userId) return true

  const sharedWith = (document.sharedWith || []).map((id) => String(id._id || id))
  if (document.visibility === "Shared" && !isSensitiveCategory(document.category) && sharedWith.includes(userId)) return true

  const userDepartment = String(user.department || "").trim()
  const documentDepartment = String(document.department || "").trim()
  if (!ownerId && document.visibility === "Department" && userDepartment &&
      userDepartment === documentDepartment && !isSensitiveCategory(document.category)) {
    return true
  }

  return !ownerId && document.visibility === "Company" && !isSensitiveCategory(document.category)
}

function canUploadDocument(user, input = {}) {
  if (!user) return { valid: false, message: "Authentication is required" }
  if (!DOCUMENT_CATEGORIES.includes(input.category)) {
    return { valid: false, message: "Choose a valid document category" }
  }
  if (!["Private", "Shared", "Department", "Company"].includes(input.visibility)) {
    return { valid: false, message: "Choose a valid document visibility" }
  }
  if (isSensitiveCategory(input.category) && input.visibility !== "Private") {
    return { valid: false, message: "Sensitive employment documents must remain private" }
  }
  if (input.employeeId && ["Department", "Company"].includes(input.visibility)) {
    return { valid: false, message: "Department and company documents cannot be assigned to an individual employee" }
  }
  if (user.role === "Employee" &&
      (input.employeeId && String(input.employeeId) !== String(user._id) ||
       input.visibility !== "Private" ||
       ["Company Policy", "Department Document"].includes(input.category))) {
    return { valid: false, message: "Employees may upload only private documents for their own profile" }
  }
  if (user.role === "Manager" &&
      input.visibility === "Company") {
    return { valid: false, message: "Managers cannot publish company-wide documents" }
  }
  if (!["Admin", "HR", "Manager", "Employee"].includes(user.role)) {
    return { valid: false, message: "Your role cannot upload documents" }
  }
  return { valid: true }
}

function validateDocumentMetadata(input = {}) {
  const title = String(input.title || "").trim()
  const folder = String(input.folder || "General").trim()
  const description = String(input.description || "").trim()
  const expiryDate = input.expiryDate ? new Date(input.expiryDate) : null
  const tags = Array.isArray(input.tags)
    ? [...new Set(input.tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean))]
    : []

  if (title.length < 2 || title.length > 180) return { error: "Document title must be between 2 and 180 characters" }
  if (folder.length > 100) return { error: "Folder name cannot exceed 100 characters" }
  if (description.length > 2000) return { error: "Description cannot exceed 2000 characters" }
  if (input.expiryDate && !Number.isFinite(expiryDate.getTime())) return { error: "Enter a valid expiry date" }
  if (tags.length > 20 || tags.some((tag) => tag.length > 40)) return { error: "Use no more than 20 tags of up to 40 characters each" }
  return { value: { title, folder: folder || "General", description, expiryDate, tags } }
}

function validateRetentionDays(value) {
  const days = Number(value)
  return Number.isInteger(days) && days >= 1 && days <= 36500
}

function buildDocumentAccessFilter(user) {
  if (["Admin", "HR"].includes(user?.role)) return {}
  const userId = user?._id
  if (!userId) return { _id: null }
  const conditions = [
    { employee: userId },
    { visibility: "Shared", sharedWith: userId, category: { $nin: [...SENSITIVE_CATEGORIES] } },
    { employee: null, visibility: "Company", category: { $nin: [...SENSITIVE_CATEGORIES] } }
  ]
  if (user.role === "Manager" && user.department) {
    conditions.push({
      visibility: "Department",
      employee: null,
      department: user.department,
      category: { $nin: [...SENSITIVE_CATEGORIES] }
    })
  } else if (user.role === "Employee" && user.department) {
    conditions.push({
      visibility: "Department",
      employee: null,
      department: user.department,
      category: { $nin: [...SENSITIVE_CATEGORIES] }
    })
  }
  return { $or: conditions }
}

module.exports = {
  DOCUMENT_CATEGORIES,
  SENSITIVE_CATEGORIES,
  buildDocumentAccessFilter,
  canReadDocument,
  canUploadDocument,
  isSensitiveCategory,
  validateDocumentMetadata,
  validateRetentionDays
}
