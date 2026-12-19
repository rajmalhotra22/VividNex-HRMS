const AssetAllocation = require("../models/AssetAllocation")
const EmployeeBankDetails = require("../models/EmployeeBankDetails")
const EmployeeDocument = require("../models/EmployeeDocument")
const LearningEnrollment = require("../models/LearningEnrollment")
const OnboardingChecklist = require("../models/OnboardingChecklist")
const PolicyAcknowledgement = require("../models/PolicyAcknowledgement")

function actorId(user) {
  return user?._id || user?.id
}

function isHrOrAdmin(user) {
  return ["Admin", "HR"].includes(user?.role)
}

function sanitizeAuditNote(value) {
  return String(value || "")
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[redacted]")
    .replace(/\d{5,}/g, "[redacted]")
    .trim()
    .slice(0, 240)
}

function addActivity(onboarding, actor, type, status = "", remarks = "") {
  onboarding.activity.push({
    type,
    actor: actorId(actor),
    status,
    remarks: sanitizeAuditNote(remarks)
  })
}

function addStatusHistory(onboarding, actor, status, note = "") {
  onboarding.status = status
  onboarding.statusHistory.push({
    status,
    changedBy: actorId(actor),
    note: sanitizeAuditNote(note)
  })
  addActivity(onboarding, actor, "Workflow status changed", status, note)
}

async function canAccessOnboarding(onboarding, user, checklist = null) {
  if (!onboarding || !user) return false
  if (isHrOrAdmin(user)) return true
  const id = String(actorId(user))
  if (user.role === "Employee") return String(onboarding.employee) === id
  if (user.role !== "Manager") return false
  if ([onboarding.reportingManager, onboarding.mentor, onboarding.onboardingCoordinator]
    .some((assigned) => assigned && String(assigned) === id)) return true

  const tasks = checklist || await OnboardingChecklist.findOne({ onboarding: onboarding._id })
    .select("tasks.assignedTo")
    .lean()
  return Boolean(tasks?.tasks?.some((task) => String(task.assignedTo) === id))
}

async function getRequirementState(onboarding) {
  const [
    documents,
    checklist,
    acknowledgements,
    enrollments,
    assets,
    bank
  ] = await Promise.all([
    EmployeeDocument.find({ onboarding: onboarding._id }).select("category required status expiryDate").lean(),
    OnboardingChecklist.findOne({ onboarding: onboarding._id }).select("tasks").lean(),
    PolicyAcknowledgement.find({ onboarding: onboarding._id }).select("policy version").lean(),
    LearningEnrollment.find({
      employee: onboarding.employee,
      course: { $in: (onboarding.templateSnapshot?.trainingCourses || []).map((item) => item.course) }
    }).select("course status progressPercentage completedAt dueDate").lean(),
    AssetAllocation.find({ onboarding: onboarding._id }).select("status requiredAcknowledgement mandatory").lean(),
    onboarding.templateSnapshot?.collectBankDetails
      ? EmployeeBankDetails.findOne({ onboarding: onboarding._id }).select("status").lean()
      : Promise.resolve(null)
  ])
  const requiredDocuments = onboarding.templateSnapshot?.requiredDocuments || []
  const requiredPolicies = onboarding.templateSnapshot?.requiredPolicies || []
  const trainingCourses = onboarding.templateSnapshot?.trainingCourses || []
  const now = new Date()

  return {
    documents: requiredDocuments.map((required) => {
      const current = documents.find((document) => document.category === required.category)
      const expired = current?.expiryDate && new Date(current.expiryDate) < now
      return {
        category: required.category,
        required: Boolean(required.required),
        submitted: Boolean(current),
        verified: Boolean(current && current.status === "Verified" && !expired),
        status: expired ? "Expired" : current?.status || "Not Submitted"
      }
    }),
    checklist: (checklist?.tasks || []).map((task) => ({
      _id: task._id,
      mandatory: task.mandatory,
      status: task.status,
      assignedTo: task.assignedTo
    })),
    policies: requiredPolicies.map((required) => {
      const acknowledged = acknowledgements.some((item) =>
        String(item.policy) === String(required.policy) &&
        Number(item.version) === Number(required.version)
      )
      return { required: Boolean(required.required), acknowledged }
    }),
    training: trainingCourses.map((required) => {
      const enrollment = enrollments.find((item) => String(item.course) === String(required.course))
      return {
        course: required.course,
        mandatory: Boolean(required.mandatory),
        completed: enrollment?.status === "Completed" || Boolean(enrollment?.completedAt),
        progressPercentage: enrollment?.progressPercentage || 0,
        dueDate: enrollment?.dueDate || null,
        status: enrollment?.status || "Not Assigned"
      }
    }),
    assets: assets.map((asset) => ({
      mandatory: Boolean(asset.mandatory && asset.requiredAcknowledgement),
      acknowledged: asset.status === "Acknowledged"
    })),
    bankRequired: Boolean(onboarding.templateSnapshot?.collectBankDetails),
    bankSubmitted: Boolean(bank),
    bankVerified: bank?.status === "Verified"
  }
}

module.exports = {
  actorId,
  addActivity,
  addStatusHistory,
  canAccessOnboarding,
  getRequirementState,
  isHrOrAdmin,
  sanitizeAuditNote
}
