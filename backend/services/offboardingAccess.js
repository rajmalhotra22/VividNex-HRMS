const Department = require("../models/Department")
const User = require("../models/User")
const { canAccessOffboarding } = require("../utils/offboardingRules")

async function findReportingManager(employee) {
  if (!employee?.department) return null
  const department = await Department.findOne({ name: employee.department })
    .select("head")
    .lean()
  if (!department?.head) return null
  const manager = await User.findOne({
    _id: department.head,
    role: "Manager",
    isActive: true,
    isDeleted: { $ne: true }
  }).select("_id")
  return manager?._id || null
}

function hasOffboardingAccess(user, offboarding) {
  return canAccessOffboarding(user, offboarding)
}

function isEmployeeSelf(user, offboarding) {
  return user?.role === "Employee" &&
    String(user._id) === String(offboarding?.employee)
}

function isAuthorizedManager(user, offboarding) {
  return user?.role === "Manager" &&
    String(user._id) === String(offboarding?.reportingManager)
}

function sanitizeOffboarding(offboarding, role) {
  const output = typeof offboarding.toObject === "function"
    ? offboarding.toObject()
    : { ...offboarding }
  delete output.__v
  delete output.alumni
  delete output.accountDeactivatedAt
  delete output.accountDeactivatedBy
  if (role === "Employee") {
    delete output.hrDecision
    delete output.managerDecision
    output.history = (output.history || []).filter((entry) =>
      !/confidential|private|settlement|interview/i.test(entry.action)
    )
  }
  if (role === "Manager") {
    delete output.hrDecision
    delete output.alumni
    delete output.accountDeactivatedAt
    delete output.accountDeactivatedBy
  }
  return output
}

function canManageClearance(user, offboarding, item) {
  if (["Admin", "HR"].includes(user?.role)) return true
  return user?.role === "Manager" &&
    String(user._id) === String(offboarding?.reportingManager) &&
    (String(item?.responsibleUser || "") === String(user._id) ||
      item?.responsibleRole === "Manager")
}

module.exports = {
  canManageClearance,
  findReportingManager,
  hasOffboardingAccess,
  isAuthorizedManager,
  isEmployeeSelf,
  sanitizeOffboarding
}
