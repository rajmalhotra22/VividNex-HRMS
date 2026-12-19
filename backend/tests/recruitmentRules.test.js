const test = require("node:test")
const assert = require("node:assert/strict")

const {
  canAccessApplication,
  canAccessJob,
  isAssignedManager,
  isManagement,
  isOfferReportingManager,
  isValidStatus,
  requiresFinalConfirmation,
  parseIndiaDate,
  sanitizeEmployeeApplication,
  validateCandidateInput,
  validateJobInput
} = require("../utils/recruitmentRules")

const validJob = {
  title: "Software Engineer",
  description: "Build and maintain internal services.",
  location: "Bengaluru",
  minimumExperience: 2,
  maximumExperience: 5,
  minimumSalary: 700000,
  maximumSalary: 1400000,
  workplace: "Hybrid",
  employmentType: "Full Time",
  vacancies: 2,
  requiredSkills: ["JavaScript", "Node.js"],
  applicationDeadline: new Date(Date.now() + 86400000).toISOString()
}

const validCandidate = {
  name: "Jordan Lee",
  email: "jordan@example.com",
  phone: "+91 98765 43210",
  experience: 4,
  currentSalary: 800000,
  expectedSalary: 1200000
}

test("valid job and candidate submissions pass business validation", () => {
  assert.equal(validateJobInput(validJob), null)
  assert.equal(validateCandidateInput(validCandidate), null)
})

test("date-only recruitment deadlines use the full Asia/Kolkata calendar day", () => {
  assert.equal(parseIndiaDate("2026-08-03", true).toISOString(), "2026-08-03T18:29:59.999Z")
  assert.equal(parseIndiaDate("2026-08-03").toISOString(), "2026-08-02T18:30:00.000Z")
  assert.equal(Number.isNaN(parseIndiaDate("2026-02-31", true).getTime()), true)
})

test("job validation rejects invalid ranges and malformed skill lists", () => {
  assert.match(validateJobInput({ ...validJob, maximumExperience: 1 }), /experience/)
  assert.match(validateJobInput({ ...validJob, maximumSalary: 1 }), /salary/)
  assert.match(validateJobInput({ ...validJob, requiredSkills: "Node.js" }), /skills/)
})

test("candidate validation rejects invalid contact and negative experience", () => {
  assert.match(validateCandidateInput({ ...validCandidate, email: "not-an-email" }), /email/)
  assert.match(validateCandidateInput({ ...validCandidate, phone: "x" }), /phone/)
  assert.match(validateCandidateInput({ ...validCandidate, experience: -1 }), /non-negative/)
})

test("job access is role-scoped for managers and employees", () => {
  const department = { name: "Engineering" }
  const managerId = "manager-1"
  const manager = { _id: managerId, role: "Manager", department: "Engineering" }
  const openJob = {
    department,
    hiringManager: { _id: managerId },
    status: "Open",
    approvalStatus: "Approved",
    applicationDeadline: new Date(Date.now() + 86400000)
  }
  assert.equal(isAssignedManager(manager, openJob), true)
  assert.equal(canAccessJob(manager, openJob), true)
  assert.equal(canAccessJob({ ...manager, department: "Finance" }, openJob), false)
  assert.equal(canAccessJob(manager, { ...openJob, status: "Pending Approval" }), true)
  assert.equal(canAccessJob(manager, {
    ...openJob,
    department: { name: "Finance" },
    status: "Pending Approval"
  }), false)
  assert.equal(canAccessJob({ role: "Employee" }, openJob), true)
  assert.equal(canAccessJob({ role: "Employee" }, { ...openJob, approvalStatus: "Pending" }), false)
})

test("candidate access is limited to management, assigned managers, or the candidate", () => {
  const application = {
    candidate: { email: "jordan@example.com" },
    assignedRecruiter: "manager-1",
    job: {
      department: { name: "Engineering" },
      hiringManager: { _id: "manager-1" }
    }
  }
  assert.equal(isManagement({ role: "HR" }), true)
  assert.equal(canAccessApplication({ role: "Admin" }, application), true)
  assert.equal(canAccessApplication({ _id: "manager-1", role: "Manager", department: "Engineering" }, application), true)
  assert.equal(canAccessApplication({ _id: "manager-2", role: "Manager", department: "Finance" }, application), false)
  assert.equal(canAccessApplication({ role: "Employee", email: "jordan@example.com" }, application), true)
  assert.equal(canAccessApplication({ role: "Employee", email: "other@example.com" }, application), false)
})

test("offer approvals are limited to the assigned reporting manager", () => {
  const offer = { reportingManager: { _id: "manager-1" } }
  assert.equal(isOfferReportingManager({ _id: "manager-1", role: "Manager" }, offer), true)
  assert.equal(isOfferReportingManager({ _id: "manager-2", role: "Manager" }, offer), false)
})

test("final candidate decisions require explicit confirmation", () => {
  assert.equal(requiresFinalConfirmation("Hired"), true)
  assert.equal(requiresFinalConfirmation("Rejected"), true)
  assert.equal(requiresFinalConfirmation("Shortlisted"), false)
  assert.equal(isValidStatus("Offer Released"), true)
  assert.equal(isValidStatus("Pending"), false)
})

test("employee application data excludes internal recruitment information", () => {
  const visible = sanitizeEmployeeApplication({
    status: "Interview",
    notes: "Confidential recruiter notes",
    rejectionReason: "Private decision",
    comments: [{ message: "Internal" }],
    assignedRecruiter: "hr-user",
    statusHistory: [{
      status: "Applied",
      changedAt: new Date(),
      changedBy: "hr-user",
      note: "Private review note"
    }]
  })
  assert.equal(visible.status, "Interview")
  assert.equal("notes" in visible, false)
  assert.equal("rejectionReason" in visible, false)
  assert.equal("comments" in visible, false)
  assert.equal("assignedRecruiter" in visible, false)
  assert.deepEqual(Object.keys(visible.statusHistory[0]).sort(), ["changedAt", "status"])
})
