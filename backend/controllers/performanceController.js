const crypto = require("crypto")
const mongoose = require("mongoose")
const Department = require("../models/Department")
const User = require("../models/User")
const Task = require("../models/Task")
const PerformanceCycle = require("../models/PerformanceCycle")
const PerformanceGoal = require("../models/PerformanceGoal")
const PerformanceReview = require("../models/PerformanceReview")
const PerformanceFeedback = require("../models/PerformanceFeedback")
const PerformanceCheckIn = require("../models/PerformanceCheckIn")
const PerformanceAppraisal = require("../models/PerformanceAppraisal")
const PerformancePlan = require("../models/PerformancePlan")
const PerformanceSkill = require("../models/PerformanceSkill")
const {
  MIN_ANONYMOUS_FEEDBACK,
  calculateWeightedScore,
  calculateGoalProgress,
  calculateWeightedGoalProgress,
  canSeeFeedbackSummary,
  canSubmitReview,
  deriveGoalStatus,
  isManagement,
  isValidId,
  reviewVisibilityFilter,
  validateAppraisalInput,
  validateCycleInput,
  validateGoalInput,
  validateRatings
} = require("../utils/performanceRules")
const {
  actorId,
  findEmployee,
  canAccessTarget,
  getVisibleEmployeeIds
} = require("../services/performanceAccess")

const employeeFields = "name employeeId department designation profilePhoto role"

function sendError(res, error) {
  console.error("Performance request failed:", error.name)
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A record for this employee and cycle already exists"
    })
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Performance details are invalid"
    })
  }
  return res.status(500).json({
    success: false,
    message: "Unable to process performance request"
  })
}

exports.getEmployees = async (req, res) => {
  try {
    const employeeIds = await getVisibleEmployeeIds(req.user)
    const employees = await User.find({
      _id: { $in: employeeIds },
      isActive: true,
      isDeleted: { $ne: true }
    }).select(employeeFields).sort({ name: 1 }).lean()
    res.json({ success: true, employees })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getFeedbackPeers = async (req, res) => {
  try {
    if (!["Employee", "Manager"].includes(req.user.role) || !req.user.department) {
      return res.status(403).json({ success: false, message: "Peer feedback is unavailable for this account" })
    }
    const employees = await User.find({
      department: req.user.department,
      isActive: true,
      isDeleted: { $ne: true }
    }).select("_id name department").sort({ name: 1 }).lean()
    res.json({ success: true, employees })
  } catch (error) {
    sendError(res, error)
  }
}

function pagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 25))
  return { page, limit, skip: (page - 1) * limit }
}

function withinCycleDate(value, cycle) {
  const date = new Date(value)
  return Number.isFinite(date.getTime()) &&
    date >= cycle.startDate && date <= cycle.endDate
}

async function getScopedCycle(id) {
  if (!isValidId(String(id || ""))) return null
  return PerformanceCycle.findById(id)
}

exports.getDashboard = async (req, res) => {
  try {
    const employeeIds = await getVisibleEmployeeIds(req.user)
    const employeeFilter = { $in: employeeIds }
    const [activeCycle, employees, goals, reviews, upcomingCheckIns, activePlans] = await Promise.all([
      PerformanceCycle.findOne({ status: { $in: ["Open", "Calibration"] } }).sort({ startDate: -1 }).lean(),
      User.countDocuments({
        _id: employeeFilter,
        isActive: true,
        isDeleted: { $ne: true }
      }),
      PerformanceGoal.find({ employee: employeeFilter }).select("status progress weight").lean(),
      PerformanceReview.find({
        employee: employeeFilter,
        status: "Finalized",
        type: "Manager"
      }).select("overallScore cycle").lean(),
      PerformanceCheckIn.countDocuments({
        employee: employeeFilter,
        status: "Scheduled",
        scheduledAt: { $gte: new Date() }
      }),
      PerformancePlan.countDocuments({
        employee: employeeFilter,
        status: "Active"
      })
    ])

    const scoreReviews = activeCycle
      ? reviews.filter((review) => String(review.cycle) === String(activeCycle._id))
      : reviews
    const avgScore = scoreReviews.length
      ? Math.round(scoreReviews.reduce((sum, review) => sum + review.overallScore, 0) /
        scoreReviews.length * 100) / 100
      : null
    const completedGoals = goals.filter((goal) => goal.status === "Completed").length
    const weightedGoalProgress = calculateWeightedGoalProgress(goals)
    const reviewCompletionRate = activeCycle && employees
      ? Math.min(100, Math.round(scoreReviews.length / employees * 100))
      : 0

    res.json({
      success: true,
      metrics: {
        employees,
        activeCycle,
        goals: goals.length,
        completedGoals,
        goalCompletionRate: weightedGoalProgress,
        finalReviews: scoreReviews.length,
        reviewCompletionRate,
        averageFinalScore: avgScore,
        upcomingCheckIns,
        activeImprovementPlans: activePlans
      }
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getAnalytics = async (req, res) => {
  try {
    const employeeIds = await getVisibleEmployeeIds(req.user)
    const employeeFilter = { $in: employeeIds }
    const [cycles, goals, reviews, skills] = await Promise.all([
      PerformanceCycle.find().sort({ startDate: 1 }).lean(),
      PerformanceGoal.find({ employee: employeeFilter }).populate("employee", "department").lean(),
      PerformanceReview.find({
        employee: employeeFilter,
        type: "Manager",
        status: "Finalized"
      }).populate("employee", "department").lean(),
      PerformanceSkill.find({
        employee: employeeFilter,
        assessedRating: { $ne: null }
      }).populate("competency", "name category").lean()
    ])

    const scoreTrend = cycles.map((cycle) => {
      const cycleReviews = reviews.filter((review) => String(review.cycle) === String(cycle._id))
      return {
        name: cycle.name,
        averageScore: cycleReviews.length
          ? Math.round(cycleReviews.reduce((sum, item) => sum + item.overallScore, 0) /
            cycleReviews.length * 100) / 100
          : null
      }
    })
    const goalStatus = ["Not Started", "In Progress", "At Risk", "Completed"].map((status) => ({
      name: status,
      value: goals.filter((goal) => goal.status === status).length
    }))
    const scoreBands = [
      { name: "1.0–1.9", min: 1, max: 2 },
      { name: "2.0–2.9", min: 2, max: 3 },
      { name: "3.0–3.9", min: 3, max: 4 },
      { name: "4.0–5.0", min: 4, max: 5.01 }
    ].map((band) => ({
      name: band.name,
      value: reviews.filter((review) =>
        review.overallScore >= band.min && review.overallScore < band.max
      ).length
    }))
    const departmentScores = new Map()
    reviews.forEach((review) => {
      const department = review.employee?.department || "Unassigned"
      const aggregate = departmentScores.get(department) || { name: department, score: 0, count: 0 }
      aggregate.score += review.overallScore
      aggregate.count += 1
      departmentScores.set(department, aggregate)
    })
    const departmentPerformance = [...departmentScores.values()].map((item) => ({
      name: item.name,
      averageScore: Math.round(item.score / item.count * 100) / 100,
      reviews: item.count
    }))
    const skillMap = new Map()
    skills.forEach((skill) => {
      const name = skill.competency?.name || "Other"
      const aggregate = skillMap.get(name) || { name, total: 0, count: 0 }
      aggregate.total += skill.assessedRating
      aggregate.count += 1
      skillMap.set(name, aggregate)
    })
    const competencyGaps = [...skillMap.values()].map((item) => ({
      name: item.name,
      averageRating: Math.round(item.total / item.count * 100) / 100,
      gap: Math.round((5 - item.total / item.count) * 100) / 100,
      assessments: item.count
    }))

    res.json({
      success: true,
      analytics: {
        scoreTrend,
        goalStatus,
        scoreBands,
        departmentPerformance,
        competencyGaps
      }
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getReport = async (req, res) => {
  try {
    const employeeIds = await getVisibleEmployeeIds(req.user)
    const [goals, reviews] = await Promise.all([
      PerformanceGoal.find({ employee: { $in: employeeIds } })
        .populate("employee", "name employeeId department designation")
        .populate("cycle", "name")
        .sort({ updatedAt: -1 })
        .lean(),
      PerformanceReview.find({
        employee: { $in: employeeIds },
        type: "Manager",
        status: "Finalized"
      })
        .populate("employee", "name employeeId department designation")
        .populate("cycle", "name")
        .select("-history")
        .sort({ finalizedAt: -1 })
        .lean()
    ])
    res.json({
      success: true,
      report: {
        goals: goals.map((goal) => ({
          employee: goal.employee,
          cycle: goal.cycle?.name,
          title: goal.title,
          type: goal.type,
          weight: goal.weight,
          progress: goal.progress,
          status: goal.status
        })),
        reviews: reviews.map((review) => ({
          employee: review.employee,
          cycle: review.cycle?.name,
          score: review.overallScore,
          finalizedAt: review.finalizedAt,
          strengths: review.strengths,
          improvementAreas: review.improvementAreas
        }))
      }
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getCycles = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    const filter = isManagement(req.user)
      ? {}
      : { status: { $in: ["Open", "Calibration", "Completed"] } }
    const [cycles, total] = await Promise.all([
      PerformanceCycle.find(filter).sort({ startDate: -1 }).skip(skip).limit(limit).lean(),
      PerformanceCycle.countDocuments(filter)
    ])
    res.json({ success: true, cycles, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.createCycle = async (req, res) => {
  try {
    const validationError = validateCycleInput(req.body)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    const cycle = await PerformanceCycle.create({
      name: req.body.name.trim(),
      description: typeof req.body.description === "string" ? req.body.description.trim() : "",
      startDate: new Date(req.body.startDate),
      endDate: new Date(req.body.endDate),
      selfReviewDeadline: req.body.selfReviewDeadline ? new Date(req.body.selfReviewDeadline) : null,
      managerReviewDeadline: req.body.managerReviewDeadline ? new Date(req.body.managerReviewDeadline) : null,
      createdBy: actorId(req.user),
      history: [{ changedBy: actorId(req.user), status: "Draft" }]
    })
    res.status(201).json({ success: true, cycle })
  } catch (error) {
    sendError(res, error)
  }
}

exports.changeCycleStatus = async (req, res) => {
  try {
    const cycle = await getScopedCycle(req.params.id)
    if (!cycle) return res.status(404).json({ success: false, message: "Review cycle not found" })
    const transitions = {
      Draft: ["Open"],
      Open: ["Calibration"],
      Calibration: ["Completed"]
    }
    if (!transitions[cycle.status]?.includes(req.body.status)) {
      return res.status(400).json({ success: false, message: "Invalid review cycle status transition" })
    }
    cycle.status = req.body.status
    if (cycle.status === "Completed") cycle.completedAt = new Date()
    cycle.history.push({ changedBy: actorId(req.user), status: cycle.status })
    await cycle.save()
    res.json({ success: true, cycle })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getGoals = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    let targetIds = await getVisibleEmployeeIds(req.user)
    if (req.query.employeeId) {
      const employee = await findEmployee(req.query.employeeId)
      if (!employee || !(await canAccessTarget(req.user, employee))) {
        return res.status(403).json({ success: false, message: "Access denied" })
      }
      targetIds = [employee._id]
    }
    const filter = { employee: { $in: targetIds } }
    if (req.query.cycleId) {
      if (!isValidId(req.query.cycleId)) return res.status(400).json({ success: false, message: "Invalid cycle ID" })
      filter.cycle = req.query.cycleId
    }
    if (["OKR", "KRA"].includes(req.query.type)) filter.type = req.query.type
    if (["Not Started", "In Progress", "At Risk", "Completed"].includes(req.query.status)) {
      filter.status = req.query.status
    }
    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const escaped = req.query.search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      filter.title = { $regex: escaped, $options: "i" }
    }
    const [goals, total] = await Promise.all([
      PerformanceGoal.find(filter)
        .populate("employee", employeeFields)
        .populate("cycle", "name status startDate endDate")
        .sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      PerformanceGoal.countDocuments(filter)
    ])
    res.json({ success: true, goals, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.createGoal = async (req, res) => {
  try {
    const validationError = validateGoalInput(req.body)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    const employee = await findEmployee(req.body.employeeId || actorId(req.user))
    if (!employee || !(await canAccessTarget(req.user, employee))) {
      return res.status(403).json({ success: false, message: "You cannot manage goals for this employee" })
    }
    const cycle = await getScopedCycle(req.body.cycleId)
    if (!cycle || cycle.status !== "Open" || !withinCycleDate(req.body.dueDate, cycle)) {
      return res.status(400).json({ success: false, message: "Choose an open cycle and a due date within it" })
    }
    const requestedStatus = req.body.status ?? "Not Started"
    if (!["Not Started", "In Progress", "At Risk", "Completed"].includes(requestedStatus)) {
      return res.status(400).json({ success: false, message: "Invalid goal status" })
    }
    const currentWeight = await PerformanceGoal.aggregate([
      { $match: { cycle: cycle._id, employee: employee._id } },
      { $group: { _id: null, total: { $sum: "$weight" } } }
    ])
    if ((currentWeight[0]?.total || 0) + Number(req.body.weight) > 100) {
      return res.status(400).json({ success: false, message: "Goal weights for an employee and cycle cannot exceed 100%" })
    }
    const progress = calculateGoalProgress(req.body.keyResults || [], req.body.progress ?? 0)
    const status = deriveGoalStatus(progress, requestedStatus)
    const goal = await PerformanceGoal.create({
      cycle: cycle._id,
      employee: employee._id,
      createdBy: actorId(req.user),
      title: req.body.title.trim(),
      description: req.body.description || "",
      type: req.body.type,
      category: req.body.category || "",
      weight: Number(req.body.weight),
      dueDate: new Date(req.body.dueDate),
      progress,
      status,
      keyResults: req.body.keyResults || [],
      history: [{ changedBy: actorId(req.user), note: "Goal created" }]
    })
    res.status(201).json({ success: true, goal })
  } catch (error) {
    sendError(res, error)
  }
}

exports.updateGoal = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid goal ID" })
    const goal = await PerformanceGoal.findById(req.params.id)
    if (!goal) return res.status(404).json({ success: false, message: "Goal not found" })
    const employee = await findEmployee(goal.employee)
    if (!(await canAccessTarget(req.user, employee))) return res.status(403).json({ success: false, message: "Access denied" })
    const cycle = await PerformanceCycle.findById(goal.cycle)
    if (!cycle || cycle.status !== "Open") return res.status(409).json({ success: false, message: "Goals can only be changed during an open cycle" })
    const keyResults = req.body.keyResults ?? goal.keyResults
    const progress = calculateGoalProgress(keyResults, req.body.progress ?? goal.progress)
    const requestedStatus = req.body.status ?? goal.status
    if (!["Not Started", "In Progress", "At Risk", "Completed"].includes(requestedStatus)) {
      return res.status(400).json({ success: false, message: "Invalid goal status" })
    }
    const updated = {
      title: req.body.title ?? goal.title,
      type: req.body.type ?? goal.type,
      weight: req.body.weight ?? goal.weight,
      dueDate: req.body.dueDate ?? goal.dueDate,
      progress,
      keyResults
    }
    const validationError = validateGoalInput(updated)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    if (!withinCycleDate(updated.dueDate, cycle)) {
      return res.status(400).json({ success: false, message: "Goal due date must remain within the review cycle" })
    }
    const otherWeight = await PerformanceGoal.aggregate([
      { $match: { cycle: goal.cycle, employee: goal.employee, _id: { $ne: goal._id } } },
      { $group: { _id: null, total: { $sum: "$weight" } } }
    ])
    if ((otherWeight[0]?.total || 0) + Number(updated.weight) > 100) {
      return res.status(400).json({ success: false, message: "Goal weights for an employee and cycle cannot exceed 100%" })
    }
    for (const field of ["title", "description", "type", "category", "weight", "dueDate", "keyResults"]) {
      if (req.body[field] !== undefined) goal[field] = req.body[field]
    }
    goal.progress = progress
    goal.status = deriveGoalStatus(progress, requestedStatus)
    goal.history.push({ changedBy: actorId(req.user), note: "Goal updated" })
    await goal.save()
    res.json({ success: true, goal })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getReviews = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    let targetIds = await getVisibleEmployeeIds(req.user)
    if (req.query.employeeId) {
      const employee = await findEmployee(req.query.employeeId)
      if (!employee || !(await canAccessTarget(req.user, employee))) {
        return res.status(403).json({ success: false, message: "Access denied" })
      }
      targetIds = [employee._id]
    }
    const filter = {
      employee: { $in: targetIds },
      ...reviewVisibilityFilter(req.user)
    }
    if (req.query.cycleId) {
      if (!isValidId(req.query.cycleId)) return res.status(400).json({ success: false, message: "Invalid cycle ID" })
      filter.cycle = req.query.cycleId
    }
    if (["Self", "Manager"].includes(req.query.type)) filter.type = req.query.type
    const [reviews, total] = await Promise.all([
      PerformanceReview.find(filter)
        .populate("employee", employeeFields)
        .populate("reviewer", "name employeeId role")
        .populate("cycle", "name status")
        .sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      PerformanceReview.countDocuments(filter)
    ])
    res.json({ success: true, reviews, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.createReview = async (req, res) => {
  try {
    const employee = await findEmployee(req.body.employeeId || actorId(req.user))
    if (!employee || !(await canAccessTarget(req.user, employee))) {
      return res.status(403).json({ success: false, message: "You cannot review this employee" })
    }
    const type = req.body.type
    if (!["Self", "Manager"].includes(type)) return res.status(400).json({ success: false, message: "Select a valid review type" })
    const isSelf = String(employee._id) === String(actorId(req.user))
    if (type === "Self" && !isSelf) return res.status(403).json({ success: false, message: "Self reviews must be submitted by the employee" })
    if (type === "Manager" && !isManagement(req.user) && req.user.role !== "Manager") {
      return res.status(403).json({ success: false, message: "Manager review access is required" })
    }
    const validationError = validateRatings(req.body.ratings)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    const cycle = await getScopedCycle(req.body.cycleId)
    if (!canSubmitReview(cycle, type)) {
      return res.status(409).json({ success: false, message: "The review cycle is closed or its submission deadline has passed" })
    }
    const review = await PerformanceReview.create({
      cycle: cycle._id,
      employee: employee._id,
      reviewer: actorId(req.user),
      type,
      ratings: req.body.ratings,
      overallScore: calculateWeightedScore(req.body.ratings),
      strengths: req.body.strengths || "",
      improvementAreas: req.body.improvementAreas || "",
      summary: req.body.summary || "",
      history: [{ changedBy: actorId(req.user), status: "Draft" }]
    })
    res.status(201).json({ success: true, review })
  } catch (error) {
    sendError(res, error)
  }
}

exports.updateReview = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid review ID" })
    const review = await PerformanceReview.findById(req.params.id)
    if (!review) return res.status(404).json({ success: false, message: "Review not found" })
    if (review.status !== "Draft" || String(review.reviewer) !== String(actorId(req.user))) {
      return res.status(409).json({ success: false, message: "Only the reviewer can edit a draft review" })
    }
    const cycle = await PerformanceCycle.findById(review.cycle)
    if (!canSubmitReview(cycle, review.type)) {
      return res.status(409).json({ success: false, message: "The review cycle is closed or its submission deadline has passed" })
    }
    if (req.body.ratings !== undefined) {
      const validationError = validateRatings(req.body.ratings)
      if (validationError) return res.status(400).json({ success: false, message: validationError })
      review.ratings = req.body.ratings
      review.overallScore = calculateWeightedScore(req.body.ratings)
    }
    for (const field of ["strengths", "improvementAreas", "summary"]) {
      if (req.body[field] !== undefined) review[field] = req.body[field]
    }
    await review.save()
    res.json({ success: true, review })
  } catch (error) {
    sendError(res, error)
  }
}

exports.submitReview = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid review ID" })
    const review = await PerformanceReview.findById(req.params.id)
    if (!review) return res.status(404).json({ success: false, message: "Review not found" })
    if (review.status !== "Draft" || String(review.reviewer) !== String(actorId(req.user))) {
      return res.status(409).json({ success: false, message: "Only the reviewer can submit a draft review" })
    }
    const cycle = await PerformanceCycle.findById(review.cycle)
    if (!canSubmitReview(cycle, review.type)) {
      return res.status(409).json({ success: false, message: "The review cycle is closed or its submission deadline has passed" })
    }
    const validationError = validateRatings(review.ratings)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    review.status = "Submitted"
    review.history.push({ changedBy: actorId(req.user), status: "Submitted" })
    await review.save()
    res.json({ success: true, review })
  } catch (error) {
    sendError(res, error)
  }
}

exports.finalizeReview = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid review ID" })
    const review = await PerformanceReview.findById(req.params.id)
    if (!review) return res.status(404).json({ success: false, message: "Review not found" })
    const cycle = await PerformanceCycle.findById(review.cycle)
    if (review.status !== "Submitted" || cycle?.status !== "Calibration") {
      return res.status(409).json({ success: false, message: "Only submitted reviews in a calibration cycle can be finalized" })
    }
    review.status = "Finalized"
    review.finalizedBy = actorId(req.user)
    review.finalizedAt = new Date()
    review.history.push({ changedBy: actorId(req.user), status: "Finalized" })
    await review.save()
    res.json({ success: true, review })
  } catch (error) {
    sendError(res, error)
  }
}

exports.reopenReview = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid review ID" })
    const review = await PerformanceReview.findById(req.params.id)
    if (!review) return res.status(404).json({ success: false, message: "Review not found" })
    if (review.status !== "Finalized") return res.status(409).json({ success: false, message: "Only finalized reviews can be reopened" })
    const cycle = await PerformanceCycle.findById(review.cycle)
    if (cycle?.status !== "Calibration") {
      return res.status(409).json({ success: false, message: "Reviews can only be reopened during cycle calibration" })
    }
    review.status = "Submitted"
    review.finalizedBy = null
    review.finalizedAt = null
    review.history.push({ changedBy: actorId(req.user), status: "Reopened" })
    await review.save()
    res.json({ success: true, review })
  } catch (error) {
    sendError(res, error)
  }
}

exports.submitFeedback = async (req, res) => {
  try {
    const employee = await findEmployee(req.body.employeeId)
    const cycle = await getScopedCycle(req.body.cycleId)
    if (!employee || !cycle || cycle.status !== "Open") {
      return res.status(400).json({ success: false, message: "Choose a valid employee and open cycle" })
    }
    if (String(employee._id) === String(actorId(req.user)) ||
        employee.department !== req.user.department ||
        !["Employee", "Manager"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Confidential feedback is limited to eligible colleagues" })
    }
    if (!Number.isInteger(Number(req.body.rating)) || Number(req.body.rating) < 1 || Number(req.body.rating) > 5 ||
        typeof req.body.comment !== "string" || req.body.comment.trim().length < 10 || req.body.comment.length > 2000) {
      return res.status(400).json({ success: false, message: "Provide a 1-5 rating and a comment of at least 10 characters" })
    }
    const feedback = await PerformanceFeedback.create({
      cycle: cycle._id,
      recipient: employee._id,
      respondent: actorId(req.user),
      rating: Number(req.body.rating),
      comment: req.body.comment.trim()
    })
    res.status(201).json({ success: true, feedback: { createdAt: feedback.createdAt } })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getFeedbackSummary = async (req, res) => {
  try {
    const employee = await findEmployee(req.params.employeeId)
    const cycle = await getScopedCycle(req.params.cycleId)
    if (!employee || !cycle || !(await canAccessTarget(req.user, employee))) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    const feedback = cycle.status === "Open"
      ? []
      : await PerformanceFeedback.find({
          recipient: employee._id,
          cycle: cycle._id
        }).select("rating comment createdAt").sort({ createdAt: -1 }).lean()
    const visible = canSeeFeedbackSummary(feedback.length)
    res.json({
      success: true,
      summary: {
        suppressed: !visible,
        minimumGroupSize: MIN_ANONYMOUS_FEEDBACK,
        responseCount: visible ? feedback.length : null,
        averageRating: visible
          ? Math.round(feedback.reduce((sum, item) => sum + item.rating, 0) / feedback.length * 100) / 100
          : null,
        comments: visible ? feedback.map(({ comment, createdAt }) => ({ comment, createdAt })) : []
      }
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getAppraisals = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    const employeeIds = await getVisibleEmployeeIds(req.user)
    const filter = { employee: { $in: employeeIds } }
    if (req.query.cycleId) {
      if (!isValidId(req.query.cycleId)) return res.status(400).json({ success: false, message: "Invalid cycle ID" })
      filter.cycle = req.query.cycleId
    }
    const [appraisals, total] = await Promise.all([
      PerformanceAppraisal.find(filter)
        .populate("employee", employeeFields)
        .populate("cycle", "name status")
        .populate("submittedBy", "name employeeId")
        .populate("decidedBy", "name employeeId")
        .sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      PerformanceAppraisal.countDocuments(filter)
    ])
    res.json({ success: true, appraisals, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.createAppraisal = async (req, res) => {
  try {
    const validationError = validateAppraisalInput(req.body)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    const employee = await findEmployee(req.body.employeeId)
    const cycle = await getScopedCycle(req.body.cycleId)
    if (!employee || !(await canAccessTarget(req.user, employee)) || !cycle || cycle.status !== "Calibration") {
      return res.status(403).json({ success: false, message: "Choose an authorized employee and a cycle in calibration" })
    }
    const finalReview = await PerformanceReview.exists({
      cycle: cycle._id,
      employee: employee._id,
      type: "Manager",
      status: "Finalized"
    })
    if (!finalReview) return res.status(409).json({ success: false, message: "Finalize the manager review before creating an appraisal" })
    const appraisal = await PerformanceAppraisal.create({
      cycle: cycle._id,
      employee: employee._id,
      submittedBy: actorId(req.user),
      status: "Pending Approval",
      promotionRecommendation: req.body.promotionRecommendation || "",
      salaryRecommendation: req.body.salaryRecommendation ?? null,
      bonusRecommendation: req.body.bonusRecommendation ?? null,
      rationale: req.body.rationale.trim(),
      history: [{ changedBy: actorId(req.user), status: "Pending Approval" }]
    })
    res.status(201).json({ success: true, appraisal })
  } catch (error) {
    sendError(res, error)
  }
}

exports.decideAppraisal = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid appraisal ID" })
    const appraisal = await PerformanceAppraisal.findById(req.params.id)
    if (!appraisal) return res.status(404).json({ success: false, message: "Appraisal not found" })
    if (appraisal.status !== "Pending Approval" || !["Approved", "Declined"].includes(req.body.status)) {
      return res.status(409).json({ success: false, message: "Select a valid decision for a pending appraisal" })
    }
    appraisal.status = req.body.status
    appraisal.decisionNote = typeof req.body.note === "string" ? req.body.note.trim().slice(0, 1000) : ""
    appraisal.decidedBy = actorId(req.user)
    appraisal.decidedAt = new Date()
    appraisal.history.push({ changedBy: actorId(req.user), status: appraisal.status })
    await appraisal.save()
    res.json({
      success: true,
      message: "Appraisal decision saved. Payroll and employee salary records were not changed.",
      appraisal
    })
  } catch (error) {
    sendError(res, error)
  }
}

async function hasSchedulingConflict(employeeId, managerId, scheduledAt, durationMinutes, excludingId) {
  const end = new Date(scheduledAt.getTime() + durationMinutes * 60000)
  const filter = {
    status: "Scheduled",
    scheduledAt: { $lt: end },
    $or: [{ employee: employeeId }, { manager: managerId }]
  }
  if (excludingId) filter._id = { $ne: excludingId }
  const existing = await PerformanceCheckIn.find(filter).select("scheduledAt durationMinutes").lean()
  return existing.some((item) =>
    item.scheduledAt.getTime() + item.durationMinutes * 60000 > scheduledAt.getTime()
  )
}

exports.getCheckIns = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    const employeeIds = await getVisibleEmployeeIds(req.user)
    const filter = isManagement(req.user)
      ? {}
      : req.user.role === "Manager"
        ? { manager: actorId(req.user) }
        : { employee: { $in: employeeIds } }
    if (req.query.from || req.query.to) {
      filter.scheduledAt = {}
      if (req.query.from && Number.isFinite(new Date(req.query.from).getTime())) filter.scheduledAt.$gte = new Date(req.query.from)
      if (req.query.to && Number.isFinite(new Date(req.query.to).getTime())) filter.scheduledAt.$lte = new Date(req.query.to)
    }
    const [checkIns, total] = await Promise.all([
      PerformanceCheckIn.find(filter)
        .populate("employee", employeeFields)
        .populate("manager", employeeFields)
        .populate("actionItems.assignedTo", "name employeeId")
        .populate("actionItems.task", "taskId title status")
        .sort({ scheduledAt: 1 }).skip(skip).limit(limit).lean(),
      PerformanceCheckIn.countDocuments(filter)
    ])
    res.json({ success: true, checkIns, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.createCheckIn = async (req, res) => {
  try {
    const employeeId = req.body.employeeId || actorId(req.user)
    const employee = await findEmployee(employeeId)
    if (!employee || !(await canAccessTarget(req.user, employee))) {
      return res.status(403).json({ success: false, message: "You cannot schedule a check-in for this employee" })
    }
    const scheduledAt = new Date(req.body.scheduledAt)
    const durationMinutes = Number(req.body.durationMinutes || 30)
    if (!Number.isFinite(scheduledAt.getTime()) || !Number.isInteger(durationMinutes) ||
        durationMinutes < 15 || durationMinutes > 180) {
      return res.status(400).json({ success: false, message: "Select a valid meeting time and duration" })
    }
    let manager
    if (req.user.role === "Manager") {
      manager = await findEmployee(actorId(req.user))
    } else {
      const department = await Department.findOne({ name: employee.department }).populate("head", employeeFields)
      manager = department?.head
      if (isManagement(req.user) && req.body.managerId) {
        const selected = await findEmployee(req.body.managerId)
        if (!selected || selected.role !== "Manager" || selected.department !== employee.department) {
          return res.status(400).json({ success: false, message: "Select an active manager in the employee's department" })
        }
        manager = selected
      }
    }
    if (!manager || manager.role !== "Manager" || manager.department !== employee.department) {
      return res.status(400).json({ success: false, message: "A valid department manager is required" })
    }
    const actionItems = []
    if (req.body.actionItems !== undefined) {
      if ((!isManagement(req.user) && req.user.role !== "Manager") ||
          !Array.isArray(req.body.actionItems) || req.body.actionItems.length > 20) {
        return res.status(400).json({ success: false, message: "Invalid action items" })
      }
      for (const item of req.body.actionItems) {
        const assignedTo = await findEmployee(item.assignedTo || employee._id)
        const dueDate = new Date(item.dueDate)
        if (!assignedTo || !(await canAccessTarget(req.user, assignedTo)) ||
            typeof item.description !== "string" || !item.description.trim() ||
            item.description.length > 500 || !Number.isFinite(dueDate.getTime()) ||
            dueDate < scheduledAt) {
          return res.status(400).json({ success: false, message: "Check each action item, due date, and assignee" })
        }
        actionItems.push({
          description: item.description.trim(),
          assignedTo: assignedTo._id,
          dueDate
        })
      }
    }
    if (await hasSchedulingConflict(employee._id, manager._id, scheduledAt, durationMinutes)) {
      return res.status(409).json({ success: false, message: "This employee or manager already has a check-in at that time" })
    }
    const checkIn = await PerformanceCheckIn.create({
      employee: employee._id,
      manager: manager._id,
      scheduledAt,
      durationMinutes,
      actionItems,
      history: [{ changedBy: actorId(req.user), action: "Check-in scheduled" }]
    })
    res.status(201).json({ success: true, checkIn })
  } catch (error) {
    sendError(res, error)
  }
}

exports.updateCheckIn = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid check-in ID" })
    const checkIn = await PerformanceCheckIn.findById(req.params.id)
    if (!checkIn) return res.status(404).json({ success: false, message: "Check-in not found" })
    const isManager = String(checkIn.manager) === String(actorId(req.user))
    const isEmployee = String(checkIn.employee) === String(actorId(req.user))
    const isHr = isManagement(req.user)
    if (!isManager && !isEmployee && !isHr) return res.status(403).json({ success: false, message: "Access denied" })

    if (req.body.scheduledAt !== undefined || req.body.durationMinutes !== undefined) {
      if (!isManager && !isHr) return res.status(403).json({ success: false, message: "Only the manager can reschedule this check-in" })
      const scheduledAt = req.body.scheduledAt ? new Date(req.body.scheduledAt) : checkIn.scheduledAt
      const durationMinutes = Number(req.body.durationMinutes ?? checkIn.durationMinutes)
      if (!Number.isFinite(scheduledAt.getTime()) || !Number.isInteger(durationMinutes) ||
          durationMinutes < 15 || durationMinutes > 180) {
        return res.status(400).json({ success: false, message: "Select a valid meeting time and duration" })
      }
      if (await hasSchedulingConflict(checkIn.employee, checkIn.manager, scheduledAt, durationMinutes, checkIn._id)) {
        return res.status(409).json({ success: false, message: "This employee or manager already has a check-in at that time" })
      }
      checkIn.scheduledAt = scheduledAt
      checkIn.durationMinutes = durationMinutes
    }
    if (req.body.employeeNotes !== undefined) {
      if (!isEmployee && !isHr) return res.status(403).json({ success: false, message: "Only the employee can edit employee notes" })
      if (typeof req.body.employeeNotes !== "string" || req.body.employeeNotes.length > 4000) return res.status(400).json({ success: false, message: "Employee notes are too long" })
      checkIn.employeeNotes = req.body.employeeNotes
    }
    if (req.body.managerNotes !== undefined) {
      if (!isManager && !isHr) return res.status(403).json({ success: false, message: "Only the manager can edit manager notes" })
      if (typeof req.body.managerNotes !== "string" || req.body.managerNotes.length > 4000) return res.status(400).json({ success: false, message: "Manager notes are too long" })
      checkIn.managerNotes = req.body.managerNotes
    }
    if (req.body.status !== undefined) {
      if (!isManager && !isHr) return res.status(403).json({ success: false, message: "Only the manager can change check-in status" })
      if (!["Scheduled", "Completed", "Cancelled"].includes(req.body.status)) return res.status(400).json({ success: false, message: "Invalid check-in status" })
      checkIn.status = req.body.status
    }
    if (req.body.actionItems !== undefined) {
      if (!isManager && !isHr) return res.status(403).json({ success: false, message: "Only the manager can manage action items" })
      if (!Array.isArray(req.body.actionItems) || req.body.actionItems.length > 20) return res.status(400).json({ success: false, message: "Invalid action items" })
      const actionItems = []
      for (const item of req.body.actionItems) {
        const assignedTo = await findEmployee(item.assignedTo || checkIn.employee)
        if (!assignedTo || !(await canAccessTarget(req.user, assignedTo)) ||
            typeof item.description !== "string" || !item.description.trim() ||
            !Number.isFinite(new Date(item.dueDate).getTime()) ||
            new Date(item.dueDate) < checkIn.scheduledAt) {
          return res.status(400).json({ success: false, message: "Check each action item and assignee" })
        }
        const existingAction = item._id ? checkIn.actionItems.id(item._id) : null
        actionItems.push({
          description: item.description.trim(),
          assignedTo: assignedTo._id,
          dueDate: new Date(item.dueDate),
          task: existingAction?.task || null,
          completedAt: existingAction?.completedAt || null,
          ...(item._id ? { _id: item._id } : {})
        })
      }
      checkIn.actionItems = actionItems
    }
    checkIn.history.push({ changedBy: actorId(req.user), action: "Check-in updated" })
    await checkIn.save()
    res.json({ success: true, checkIn })
  } catch (error) {
    sendError(res, error)
  }
}

exports.createActionTask = async (req, res) => {
  const session = await mongoose.startSession()
  try {
    if (!isValidId(req.params.id) || !isValidId(req.params.actionId)) {
      return res.status(400).json({ success: false, message: "Invalid check-in or action item ID" })
    }
    let result
    await session.withTransaction(async () => {
      const checkIn = await PerformanceCheckIn.findById(req.params.id).session(session)
      if (!checkIn) throw Object.assign(new Error("Check-in not found"), { status: 404 })
      if (String(checkIn.manager) !== String(actorId(req.user)) && !isManagement(req.user)) {
        throw Object.assign(new Error("Access denied"), { status: 403 })
      }
      const action = checkIn.actionItems.id(req.params.actionId)
      if (!action) throw Object.assign(new Error("Action item not found"), { status: 404 })
      if (action.task) throw Object.assign(new Error("A task already exists for this action item"), { status: 409 })
      const employee = await findEmployee(action.assignedTo)
      if (!employee || !(await canAccessTarget(req.user, employee))) {
        throw Object.assign(new Error("Action assignee is not authorized"), { status: 403 })
      }
      const startDate = new Date()
      if (action.dueDate < startDate) {
        throw Object.assign(new Error("Action due date has passed"), { status: 400 })
      }
      const [task] = await Task.create([{
        taskId: `TSK-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
        title: action.description.slice(0, 150),
        description: `Created from a performance check-in action item.`,
        assignedTo: employee._id,
        assignedBy: actorId(req.user),
        department: employee.department || "Unassigned",
        startDate,
        dueDate: action.dueDate,
        activities: [{ performedBy: actorId(req.user), action: "Created from performance check-in" }]
      }], { session })
      action.task = task._id
      await checkIn.save({ session })
      result = task
    })
    res.status(201).json({ success: true, task: result })
  } catch (error) {
    if (error.status) return res.status(error.status).json({ success: false, message: error.message })
    sendError(res, error)
  } finally {
    await session.endSession()
  }
}
