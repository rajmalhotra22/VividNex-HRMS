const MIN_ANONYMOUS_FEEDBACK = 3

function isManagement(user) {
  return ["Admin", "HR"].includes(user?.role)
}

function isValidId(value) {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value)
}

function isValidDate(value) {
  if (value === null || value === undefined || value === "") return false
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return false
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return date.toISOString().slice(0, 10) === value
  }
  return true
}

function validateCycleInput(body) {
  if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100) {
    return "Enter a valid review cycle name"
  }
  if (!isValidDate(body.startDate) || !isValidDate(body.endDate) ||
      new Date(body.endDate) <= new Date(body.startDate)) {
    return "The cycle end date must be after its start date"
  }
  for (const field of ["selfReviewDeadline", "managerReviewDeadline"]) {
    if (body[field] && (!isValidDate(body[field]) ||
        new Date(body[field]) < new Date(body.startDate) ||
        new Date(body[field]) > new Date(body.endDate))) {
      return "Review deadlines must fall within the cycle"
    }
  }
  return null
}

function validateGoalInput(body) {
  if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 160) {
    return "Enter a valid goal title"
  }
  if (!["OKR", "KRA"].includes(body.type)) return "Select OKR or KRA"
  if (!Number.isInteger(Number(body.weight)) || Number(body.weight) < 1 || Number(body.weight) > 100) {
    return "Goal weight must be between 1 and 100"
  }
  if (!isValidDate(body.dueDate)) return "Select a valid goal due date"
  const progress = body.progress === undefined ? 0 : Number(body.progress)
  if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
    return "Goal progress must be between 0 and 100"
  }
  if (body.keyResults !== undefined &&
      (!Array.isArray(body.keyResults) || body.keyResults.length > 20 ||
       body.keyResults.some((item) =>
         !item || typeof item !== "object" ||
         typeof item.title !== "string" || !item.title.trim() ||
         typeof item.target !== "string" || !item.target.trim() ||
         !Number.isFinite(Number(item.progress ?? 0)) ||
         Number(item.progress ?? 0) < 0 || Number(item.progress ?? 0) > 100))) {
    return "Check the key result titles, targets, and progress values"
  }
  return null
}

function calculateGoalProgress(keyResults, manualProgress = 0) {
  if (!Array.isArray(keyResults) || keyResults.length === 0) {
    const progress = Number(manualProgress)
    return Number.isFinite(progress) ? Math.round(progress * 100) / 100 : null
  }
  const average = keyResults.reduce((sum, item) => sum + Number(item.progress ?? 0), 0) /
    keyResults.length
  return Math.round(average * 100) / 100
}

function calculateWeightedGoalProgress(goals) {
  const totalWeight = goals.reduce((sum, goal) => sum + Number(goal.weight || 0), 0)
  if (!totalWeight) return 0
  const weightedProgress = goals.reduce(
    (sum, goal) => sum + Number(goal.progress || 0) * Number(goal.weight || 0),
    0
  ) / totalWeight
  return Math.round(weightedProgress * 100) / 100
}

function deriveGoalStatus(progress, requestedStatus) {
  if (progress >= 100) return "Completed"
  if (requestedStatus === "At Risk") return "At Risk"
  return progress > 0 ? "In Progress" : "Not Started"
}

function validateRatings(ratings) {
  if (!Array.isArray(ratings) || ratings.length === 0 || ratings.length > 20) {
    return "Add between 1 and 20 review ratings"
  }
  const valid = ratings.every((item) =>
    typeof item.category === "string" && item.category.trim() &&
    Number.isFinite(Number(item.rating)) && Number(item.rating) >= 1 && Number(item.rating) <= 5 &&
    Number.isInteger(Number(item.weight)) && Number(item.weight) >= 1 && Number(item.weight) <= 100)
  if (!valid) return "Review ratings must include a category, a 1-5 score, and a valid weight"
  if (ratings.reduce((sum, item) => sum + Number(item.weight), 0) !== 100) {
    return "Review rating weights must total 100%"
  }
  return null
}

function calculateWeightedScore(ratings) {
  const error = validateRatings(ratings)
  if (error) return null
  const score = ratings.reduce(
    (sum, item) => sum + Number(item.rating) * Number(item.weight),
    0
  ) / 100
  return Math.round(score * 100) / 100
}

function canAccessEmployee(user, employee, isDepartmentHead = false) {
  if (!employee || !user) return false
  if (isManagement(user)) return true
  if (user.role === "Employee") return employee._id?.toString() === user._id?.toString()
  return user.role === "Manager" &&
    isDepartmentHead &&
    employee.department === user.department
}

function canSeeFeedbackSummary(feedbackCount) {
  return feedbackCount >= MIN_ANONYMOUS_FEEDBACK
}

function reviewVisibilityFilter(user) {
  if (isManagement(user)) return {}
  if (user?.role === "Employee") {
    return {
      $or: [
        { type: "Self", reviewer: user._id },
        { type: "Manager", status: "Finalized" }
      ]
    }
  }
  if (user?.role === "Manager") {
    return {
      $or: [
        { reviewer: user._id },
        { status: { $in: ["Submitted", "Finalized"] } }
      ]
    }
  }
  return { _id: null }
}

function canSubmitReview(cycle, type, now = new Date()) {
  if (!cycle || cycle.status !== "Open") return false
  const deadline = type === "Self"
    ? cycle.selfReviewDeadline
    : cycle.managerReviewDeadline
  return !deadline || new Date(now) <= new Date(deadline)
}

function validateAppraisalInput(body) {
  if (typeof body.rationale !== "string" || !body.rationale.trim() || body.rationale.length > 3000) {
    return "Provide a concise appraisal rationale"
  }
  for (const field of ["salaryRecommendation", "bonusRecommendation"]) {
    if (body[field] !== undefined && body[field] !== null &&
        (!Number.isFinite(Number(body[field])) || Number(body[field]) < 0)) {
      return "Compensation recommendations must be non-negative numbers"
    }
  }
  if (body.promotionRecommendation !== undefined &&
      (typeof body.promotionRecommendation !== "string" || body.promotionRecommendation.length > 1000)) {
    return "Promotion recommendation is too long"
  }
  return null
}

module.exports = {
  MIN_ANONYMOUS_FEEDBACK,
  isManagement,
  isValidId,
  validateCycleInput,
  validateGoalInput,
  calculateGoalProgress,
  calculateWeightedGoalProgress,
  deriveGoalStatus,
  validateRatings,
  calculateWeightedScore,
  canAccessEmployee,
  canSeeFeedbackSummary,
  reviewVisibilityFilter,
  canSubmitReview,
  validateAppraisalInput
}
