const test = require("node:test")
const assert = require("node:assert/strict")
const {
  canTransitionOnboarding,
  calculateOnboardingProgress,
  calculateProbationEndDate,
  validateAssetAllocation,
  validateBankDetails,
  validateChecklistStatus,
  validateJoiningProfile,
  validateOnboardingCompletion,
  sanitizeManagerRequirements
} = require("../utils/onboardingRules")

function validProfile() {
  return {
    personalEmail: "new.joiner@example.test",
    mobile: "+91 9876543210",
    alternatePhone: "",
    currentAddress: { line1: "12 Example Road", city: "Pune", state: "Maharashtra", country: "India", postalCode: "411001" },
    sameAsCurrentAddress: true,
    emergencyContacts: [{ name: "Sample Contact", relationship: "Parent", phone: "9876543211" }],
    education: [{ qualification: "BSc", institution: "Example College" }],
    previousEmployment: [],
    noPreviousEmployment: true
  }
}

test("onboarding workflow allows only explicit valid status transitions", () => {
  assert.equal(canTransitionOnboarding("Invited", "In Progress"), true)
  assert.equal(canTransitionOnboarding("Pending Final Approval", "Completed"), true)
  assert.equal(canTransitionOnboarding("Invited", "Completed"), false)
  assert.equal(canTransitionOnboarding("Completed", "In Progress"), false)
})

test("joining profile validates required fields while optional details remain optional", () => {
  assert.equal(validateJoiningProfile(validProfile()), null)
  assert.match(validateJoiningProfile({ ...validProfile(), personalEmail: "bad" }), /personal email/)
  assert.match(validateJoiningProfile({ ...validProfile(), emergencyContacts: [] }), /emergency contact/)
  assert.match(validateJoiningProfile({ ...validProfile(), education: [] }), /education/)
  assert.match(validateJoiningProfile({ ...validProfile(), noPreviousEmployment: false }), /previous employment/)
})

test("mandatory checklist waivers require HR/Admin and an audit reason", () => {
  assert.equal(validateChecklistStatus({
    status: "Not Applicable", isMandatory: true, actorRole: "HR", reason: "Not relevant to this role"
  }), null)
  assert.match(validateChecklistStatus({
    status: "Not Applicable", isMandatory: true, actorRole: "Manager", reason: "Not relevant to this role"
  }), /Only HR or Admin/)
  assert.match(validateChecklistStatus({
    status: "Not Applicable", isMandatory: true, actorRole: "Admin", reason: "No"
  }), /documented reason/)
})

test("onboarding progress and final approval are based on actual requirement state", () => {
  const onboarding = { status: "In Progress", profile: { ...validProfile(), submittedAt: new Date() } }
  const requirements = {
    documents: [{ required: true, verified: true }],
    checklist: [{ mandatory: true, status: "Completed" }],
    policies: [{ required: true, acknowledged: true }],
    training: [{ mandatory: true, completed: true }],
    assets: [{ mandatory: true, acknowledged: true }],
    bankRequired: true,
    bankSubmitted: true,
    bankVerified: true
  }
  assert.equal(calculateOnboardingProgress(onboarding, requirements), 92)
  assert.deepEqual(validateOnboardingCompletion({
    profileSubmitted: true, ...requirements, finalApproval: false
  }), ["authorized HR final approval"])
  assert.deepEqual(validateOnboardingCompletion({
    profileSubmitted: true, ...requirements, finalApproval: true
  }), [])
  assert.equal(calculateOnboardingProgress({ ...onboarding, status: "Completed" }, requirements), 100)
  assert.deepEqual(validateOnboardingCompletion({
    profileSubmitted: true,
    ...requirements,
    bankVerified: false,
    finalApproval: true
  }), ["verified bank details"])
})

test("bank details and asset allocation reject invalid or mismatched values", () => {
  const bank = {
    accountHolderName: "Sample Employee",
    bankName: "Example Bank",
    accountNumber: "123456789012",
    confirmAccountNumber: "123456789012",
    ifscCode: "EXAM0001234",
    accountType: "Salary"
  }
  assert.equal(validateBankDetails(bank), null)
  assert.match(validateBankDetails({ ...bank, confirmAccountNumber: "000000000000" }), /do not match/)
  assert.match(validateBankDetails({ ...bank, ifscCode: "bad" }), /IFSC/)
  assert.equal(validateAssetAllocation({
    assetId: "VN-LT-100",
    assetName: "Laptop",
    category: "Laptop",
    condition: "New"
  }), null)
  assert.match(validateAssetAllocation({ assetId: "x", assetName: "Unknown", category: "Cash" }), /category/)
})

test("probation dates are calculated with validated day counts", () => {
  assert.equal(calculateProbationEndDate("2026-01-01T00:00:00.000Z", 90).toISOString(), "2026-04-01T00:00:00.000Z")
  assert.equal(calculateProbationEndDate("invalid", 90), null)
  assert.equal(calculateProbationEndDate("2026-01-01", 0), null)
})

test("manager requirement responses exclude private document, policy, asset and bank state", () => {
  const managerId = "manager-1"
  const safe = sanitizeManagerRequirements({
    documents: [{ category: "Identity Proof", status: "Verified" }],
    policies: [{ acknowledged: false }],
    assets: [{ acknowledged: false }],
    bankRequired: true,
    bankSubmitted: true,
    bankVerified: false,
    training: [{ course: "course-1", completed: false }]
  }, [
    { _id: "task-1", assignedTo: managerId, mandatory: true, status: "Pending" },
    { _id: "task-2", assignedTo: "another-manager", mandatory: true, status: "Completed" }
  ], managerId)

  assert.deepEqual(safe.documents, [])
  assert.deepEqual(safe.policies, [])
  assert.deepEqual(safe.assets, [])
  assert.equal(safe.bankRequired, false)
  assert.equal(safe.bankSubmitted, false)
  assert.equal(safe.bankVerified, false)
  assert.deepEqual(safe.checklist, [{ _id: "task-1", mandatory: true, status: "Pending" }])
  assert.deepEqual(safe.training, [{ course: "course-1", completed: false }])
})
