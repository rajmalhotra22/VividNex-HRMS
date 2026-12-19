const Department = require("../models/Department")
const PerformanceCompetency = require("../models/PerformanceCompetency")
const PerformanceSkill = require("../models/PerformanceSkill")
const PerformancePlan = require("../models/PerformancePlan")
const PerformanceSuccessionPlan = require("../models/PerformanceSuccessionPlan")
const {
  actorId,
  findEmployee,
  canAccessTarget,
  getVisibleEmployeeIds,
  isDepartmentHead
} = require("../services/performanceAccess")
const { isManagement, isValidId } = require("../utils/performanceRules")

const employeeFields = "name employeeId department designation profilePhoto role"

function sendError(res, error) {
  console.error("Performance talent request failed:", error.name)
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "This competency or employee skill already exists"
    })
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Talent details are invalid"
    })
  }
  return res.status(500).json({
    success: false,
    message: "Unable to process talent request"
  })
}

function pagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 25))
  return { page, limit, skip: (page - 1) * limit }
}

function slug(value) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

exports.getCompetencies = async (req, res) => {
  try {
    const filter = req.user.role === "Admin" || req.user.role === "HR"
      ? {}
      : { active: true }
    const competencies = await PerformanceCompetency.find(filter)
      .sort({ category: 1, name: 1 })
      .lean()
    res.json({ success: true, competencies })
  } catch (error) {
    sendError(res, error)
  }
}

exports.createCompetency = async (req, res) => {
  try {
    const { name, category, description = "" } = req.body
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
        typeof category !== "string" || !category.trim() || category.trim().length > 80 ||
        typeof description !== "string" || description.length > 1000) {
      return res.status(400).json({ success: false, message: "Enter a valid competency name, category, and description" })
    }
    const competency = await PerformanceCompetency.create({
      key: slug(name),
      name: name.trim(),
      category: category.trim(),
      description: description.trim(),
      createdBy: actorId(req.user)
    })
    res.status(201).json({ success: true, competency })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getSkills = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    let employeeIds = await getVisibleEmployeeIds(req.user)
    if (req.query.employeeId) {
      const employee = await findEmployee(req.query.employeeId)
      if (!employee || !(await canAccessTarget(req.user, employee))) {
        return res.status(403).json({ success: false, message: "Access denied" })
      }
      employeeIds = [employee._id]
    }
    const filter = { employee: { $in: employeeIds } }
    if (req.query.competencyId) {
      if (!isValidId(req.query.competencyId)) return res.status(400).json({ success: false, message: "Invalid competency ID" })
      filter.competency = req.query.competencyId
    }
    const [skills, total] = await Promise.all([
      PerformanceSkill.find(filter)
        .populate("employee", employeeFields)
        .populate("competency", "name category description")
        .populate("assessedBy", "name employeeId")
        .sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      PerformanceSkill.countDocuments(filter)
    ])
    res.json({ success: true, skills, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.saveSkill = async (req, res) => {
  try {
    const employee = await findEmployee(req.body.employeeId || actorId(req.user))
    if (!employee || !(await canAccessTarget(req.user, employee))) {
      return res.status(403).json({ success: false, message: "You cannot update this employee's skill profile" })
    }
    if (!isValidId(String(req.body.competencyId || ""))) {
      return res.status(400).json({ success: false, message: "Select a valid competency" })
    }
    const competency = await PerformanceCompetency.findOne({
      _id: req.body.competencyId,
      active: true
    })
    if (!competency) return res.status(404).json({ success: false, message: "Competency not found" })

    const canAssess = isManagement(req.user) ||
      await isDepartmentHead(req.user, employee)
    const update = {}
    if (req.body.selfRating !== undefined) {
      if (String(actorId(req.user)) !== String(employee._id) ||
          !Number.isInteger(Number(req.body.selfRating)) ||
          Number(req.body.selfRating) < 1 || Number(req.body.selfRating) > 5) {
        return res.status(400).json({ success: false, message: "Self rating must be between 1 and 5" })
      }
      update.selfRating = Number(req.body.selfRating)
    }
    if (req.body.assessedRating !== undefined) {
      if (!canAssess) return res.status(403).json({ success: false, message: "Only HR or the department head can assess this skill" })
      if (!Number.isInteger(Number(req.body.assessedRating)) ||
          Number(req.body.assessedRating) < 1 || Number(req.body.assessedRating) > 5) {
        return res.status(400).json({ success: false, message: "Assessment rating must be between 1 and 5" })
      }
      update.assessedRating = Number(req.body.assessedRating)
      update.assessedBy = actorId(req.user)
      update.assessedAt = new Date()
    }
    if (req.body.notes !== undefined) {
      if (!canAssess || typeof req.body.notes !== "string" || req.body.notes.length > 1000) {
        return res.status(403).json({ success: false, message: "Skill notes require an authorized assessor" })
      }
      update.notes = req.body.notes.trim()
    }
    if (!Object.keys(update).length) {
      return res.status(400).json({ success: false, message: "Provide a self rating or an assessor update" })
    }
    const skill = await PerformanceSkill.findOneAndUpdate(
      { employee: employee._id, competency: competency._id },
      { $set: update, $setOnInsert: { employee: employee._id, competency: competency._id } },
      { returnDocument: "after", upsert: true, runValidators: true }
    )
      .populate("employee", employeeFields)
      .populate("competency", "name category")
      .populate("assessedBy", "name employeeId")
    res.status(200).json({ success: true, skill })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getImprovementPlans = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    let employeeIds = await getVisibleEmployeeIds(req.user)
    if (req.query.employeeId) {
      const employee = await findEmployee(req.query.employeeId)
      if (!employee || !(await canAccessTarget(req.user, employee))) {
        return res.status(403).json({ success: false, message: "Access denied" })
      }
      employeeIds = [employee._id]
    }
    const filter = { employee: { $in: employeeIds } }
    if (["Draft", "Active", "Completed", "Escalated", "Cancelled"].includes(req.query.status)) {
      filter.status = req.query.status
    }
    const [plans, total] = await Promise.all([
      PerformancePlan.find(filter)
        .populate("employee", employeeFields)
        .populate("cycle", "name")
        .populate("createdBy", "name employeeId")
        .sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      PerformancePlan.countDocuments(filter)
    ])
    res.json({ success: true, plans, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.createImprovementPlan = async (req, res) => {
  try {
    const employee = await findEmployee(req.body.employeeId)
    const startDate = new Date(req.body.startDate)
    const endDate = new Date(req.body.endDate)
    if (!employee || !(await canAccessTarget(req.user, employee))) {
      return res.status(403).json({ success: false, message: "You cannot create a plan for this employee" })
    }
    if (typeof req.body.reason !== "string" || !req.body.reason.trim() ||
        req.body.reason.length > 3000 || !Number.isFinite(startDate.getTime()) ||
        !Number.isFinite(endDate.getTime()) || endDate <= startDate ||
        !Array.isArray(req.body.milestones) || req.body.milestones.length === 0 ||
        req.body.milestones.length > 20 ||
        req.body.milestones.some((item) =>
          typeof item.title !== "string" || !item.title.trim() ||
          !Number.isFinite(new Date(item.dueDate).getTime()) ||
          new Date(item.dueDate) < startDate || new Date(item.dueDate) > endDate)) {
      return res.status(400).json({ success: false, message: "Provide a reason, valid plan dates, and measurable milestones" })
    }
    const plan = await PerformancePlan.create({
      cycle: isValidId(String(req.body.cycleId || "")) ? req.body.cycleId : null,
      employee: employee._id,
      createdBy: actorId(req.user),
      reason: req.body.reason.trim(),
      startDate,
      endDate,
      milestones: req.body.milestones.map((item) => ({
        title: item.title.trim(),
        dueDate: new Date(item.dueDate)
      })),
      status: "Active",
      history: [{ changedBy: actorId(req.user), status: "Active", note: "Plan created" }]
    })
    res.status(201).json({ success: true, plan })
  } catch (error) {
    sendError(res, error)
  }
}

exports.changeImprovementPlan = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid plan ID" })
    const plan = await PerformancePlan.findById(req.params.id)
    if (!plan) return res.status(404).json({ success: false, message: "Improvement plan not found" })
    const employee = await findEmployee(plan.employee)
    if (!(await canAccessTarget(req.user, employee))) return res.status(403).json({ success: false, message: "Access denied" })
    const transitions = {
      Active: ["Completed", "Escalated", "Cancelled"],
      Draft: ["Active", "Cancelled"],
      Completed: [],
      Escalated: ["Active", "Cancelled"],
      Cancelled: []
    }
    if (!transitions[plan.status]?.includes(req.body.status)) {
      return res.status(400).json({ success: false, message: "Invalid improvement plan transition" })
    }
    plan.status = req.body.status
    if (req.body.outcome !== undefined) {
      if (typeof req.body.outcome !== "string" || req.body.outcome.length > 2000) {
        return res.status(400).json({ success: false, message: "Outcome is too long" })
      }
      plan.outcome = req.body.outcome.trim()
    }
    plan.history.push({
      changedBy: actorId(req.user),
      status: req.body.status,
      note: typeof req.body.note === "string" ? req.body.note.trim().slice(0, 500) : ""
    })
    await plan.save()
    res.json({ success: true, plan })
  } catch (error) {
    sendError(res, error)
  }
}

async function successionFilter(user) {
  if (isManagement(user)) return {}
  if (user.role !== "Manager" ||
      !await Department.exists({ name: user.department, head: actorId(user) })) {
    return { department: "__no_access__" }
  }
  return { department: user.department }
}

exports.getSuccessionPlans = async (req, res) => {
  try {
    const filter = await successionFilter(req.user)
    const plans = await PerformanceSuccessionPlan.find(filter)
      .populate("incumbent", employeeFields)
      .populate("successors.employee", employeeFields)
      .populate("createdBy", "name employeeId")
      .sort({ department: 1, roleTitle: 1 })
      .lean()
    res.json({ success: true, plans })
  } catch (error) {
    sendError(res, error)
  }
}

exports.saveSuccessionPlan = async (req, res) => {
  try {
    const { department, roleTitle, incumbent, successors = [], criticality = "Medium" } = req.body
    if (typeof department !== "string" || !department.trim() ||
        typeof roleTitle !== "string" || !roleTitle.trim() || roleTitle.trim().length > 120 ||
        !["Low", "Medium", "High"].includes(criticality) ||
        !Array.isArray(successors) || successors.length > 10) {
      return res.status(400).json({ success: false, message: "Enter valid succession plan details" })
    }
    if (req.user.role === "Manager") {
      const isHead = await Department.exists({ name: department, head: actorId(req.user) })
      if (!isHead) return res.status(403).json({ success: false, message: "Managers may nominate successors only for their own department" })
    }
    const departmentExists = await Department.exists({ name: department.trim() })
    if (!departmentExists) return res.status(400).json({ success: false, message: "Select an existing department" })

    let incumbentUser = null
    if (incumbent) {
      incumbentUser = await findEmployee(incumbent)
      if (!incumbentUser || incumbentUser.department !== department.trim()) {
        return res.status(400).json({ success: false, message: "Incumbent must belong to this department" })
      }
    }
    const normalizedSuccessors = []
    for (const item of successors) {
      const employee = await findEmployee(item.employee)
      if (!employee || employee.department !== department.trim() ||
          String(employee._id) === String(incumbentUser?._id) ||
          !["Ready Now", "1-2 Years", "3-5 Years"].includes(item.readiness) ||
          normalizedSuccessors.some((candidate) => String(candidate.employee) === String(employee._id))) {
        return res.status(400).json({ success: false, message: "Select unique department successors with valid readiness" })
      }
      normalizedSuccessors.push({
        employee: employee._id,
        readiness: item.readiness,
        strengths: typeof item.strengths === "string" ? item.strengths.slice(0, 1000) : "",
        developmentNeeds: typeof item.developmentNeeds === "string" ? item.developmentNeeds.slice(0, 1000) : ""
      })
    }
    let plan
    if (req.params.id) {
      if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid succession plan ID" })
      plan = await PerformanceSuccessionPlan.findById(req.params.id)
      if (!plan) return res.status(404).json({ success: false, message: "Succession plan not found" })
      const filter = await successionFilter(req.user)
      if (filter.department && filter.department !== plan.department) {
        return res.status(403).json({ success: false, message: "Access denied" })
      }
      plan.department = department.trim()
      plan.roleTitle = roleTitle.trim()
      plan.incumbent = incumbentUser?._id || null
      plan.criticality = criticality
      plan.successors = normalizedSuccessors
      if (req.body.status && ["Active", "Archived"].includes(req.body.status)) plan.status = req.body.status
      plan.history.push({ changedBy: actorId(req.user), action: "Succession plan updated" })
      await plan.save()
    } else {
      plan = await PerformanceSuccessionPlan.create({
        department: department.trim(),
        roleTitle: roleTitle.trim(),
        incumbent: incumbentUser?._id || null,
        criticality,
        successors: normalizedSuccessors,
        createdBy: actorId(req.user),
        history: [{ changedBy: actorId(req.user), action: "Succession plan created" }]
      })
    }
    res.status(req.params.id ? 200 : 201).json({ success: true, plan })
  } catch (error) {
    sendError(res, error)
  }
}
