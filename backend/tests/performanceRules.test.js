const test = require("node:test")
const assert = require("node:assert/strict")

const {
  MIN_ANONYMOUS_FEEDBACK,
  calculateWeightedScore,
  calculateGoalProgress,
  calculateWeightedGoalProgress,
  canAccessEmployee,
  canSeeFeedbackSummary,
  canSubmitReview,
  deriveGoalStatus,
  reviewVisibilityFilter,
  validateAppraisalInput,
  validateCycleInput,
  validateGoalInput,
  validateRatings
} = require("../utils/performanceRules")

const validRatings = [
  { category: "Outcomes", rating: 4, weight: 60 },
  { category: "Collaboration", rating: 5, weight: 40 }
]

test("review weights must total 100 and score is calculated from validated ratings", () => {
  assert.equal(validateRatings(validRatings), null)
  assert.equal(calculateWeightedScore(validRatings), 4.4)
  assert.match(validateRatings([{ ...validRatings[0], weight: 50 }, validRatings[1]]), /100%/)
  assert.equal(calculateWeightedScore([{ ...validRatings[0], weight: 20 }, validRatings[1]]), null)
})

test("cycle and goal validation reject invalid dates, weights, and key results", () => {
  assert.equal(validateCycleInput({
    name: "FY 2026",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    selfReviewDeadline: "2026-10-01"
  }), null)
  assert.match(validateCycleInput({
    name: "FY 2026", startDate: "2026-12-31", endDate: "2026-01-01"
  }), /end date/)
  assert.match(validateCycleInput({
    name: "FY 2026", startDate: null, endDate: "2026-12-31"
  }), /end date/)
  assert.match(validateCycleInput({
    name: "FY 2026", startDate: "2026-02-31", endDate: "2026-12-31"
  }), /end date/)
  assert.equal(validateGoalInput({
    title: "Improve onboarding", type: "OKR", weight: 40,
    dueDate: "2026-12-01",
    keyResults: [{ title: "Reduce time", target: "30 days", progress: 50 }]
  }), null)
  assert.match(validateGoalInput({
    title: "Improve onboarding", type: "OKR", weight: 40,
    dueDate: "2026-12-01", keyResults: [null]
  }), /key result/)
  assert.match(validateGoalInput({
    title: "Improve onboarding", type: "OKR", weight: 101,
    dueDate: "2026-12-01", progress: 10
  }), /weight/)
})

test("goal progress uses key-result averages and goal weights", () => {
  assert.equal(calculateGoalProgress([
    { progress: 40 },
    { progress: 80 }
  ]), 60)
  assert.equal(calculateGoalProgress([], 27.5), 27.5)
  assert.equal(calculateWeightedGoalProgress([
    { progress: 50, weight: 60 },
    { progress: 100, weight: 40 }
  ]), 70)
  assert.equal(calculateWeightedGoalProgress([]), 0)
  assert.equal(deriveGoalStatus(100, "At Risk"), "Completed")
  assert.equal(deriveGoalStatus(0, "In Progress"), "Not Started")
  assert.equal(deriveGoalStatus(45, "At Risk"), "At Risk")
})

test("review visibility prevents employees and managers seeing unpublished peer reviews", () => {
  const employee = { _id: "employee-1", role: "Employee" }
  const employeeFilter = reviewVisibilityFilter(employee)
  assert.deepEqual(employeeFilter.$or, [
    { type: "Self", reviewer: employee._id },
    { type: "Manager", status: "Finalized" }
  ])
  const manager = { _id: "manager-1", role: "Manager" }
  const managerFilter = reviewVisibilityFilter(manager)
  assert.deepEqual(managerFilter.$or, [
    { reviewer: manager._id },
    { status: { $in: ["Submitted", "Finalized"] } }
  ])
  assert.deepEqual(reviewVisibilityFilter({ role: "HR" }), {})
})

test("reviews can only be submitted during an open cycle and before the matching deadline", () => {
  const now = new Date("2026-06-01T00:00:00Z")
  assert.equal(canSubmitReview({
    status: "Open",
    selfReviewDeadline: new Date("2026-06-02T00:00:00Z")
  }, "Self", now), true)
  assert.equal(canSubmitReview({
    status: "Open",
    managerReviewDeadline: new Date("2026-05-31T23:59:59Z")
  }, "Manager", now), false)
  assert.equal(canSubmitReview({ status: "Calibration" }, "Self", now), false)
})

test("manager access is limited to department-head direct reports and employees see only themselves", () => {
  const manager = { _id: "manager", role: "Manager", department: "Engineering" }
  const directReport = { _id: "employee", department: "Engineering" }
  assert.equal(canAccessEmployee(manager, directReport, true), true)
  assert.equal(canAccessEmployee(manager, directReport, false), false)
  assert.equal(canAccessEmployee({ ...manager, department: "Finance" }, directReport, true), false)
  assert.equal(canAccessEmployee({ _id: "employee", role: "Employee" }, directReport), true)
  assert.equal(canAccessEmployee({ _id: "other", role: "Employee" }, directReport), false)
  assert.equal(canAccessEmployee({ role: "HR" }, directReport), true)
})

test("anonymous feedback summaries are suppressed below the minimum group size", () => {
  assert.equal(canSeeFeedbackSummary(MIN_ANONYMOUS_FEEDBACK - 1), false)
  assert.equal(canSeeFeedbackSummary(MIN_ANONYMOUS_FEEDBACK), true)
})

test("appraisal compensation recommendations cannot be negative", () => {
  assert.equal(validateAppraisalInput({ rationale: "Strong results" }), null)
  assert.match(validateAppraisalInput({
    rationale: "Strong results",
    salaryRecommendation: -1
  }), /non-negative/)
})
