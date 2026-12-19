const mongoose = require("mongoose")
const Department = require("../models/Department")
const LearningCourse = require("../models/LearningCourse")
const CompanyPolicy = require("../models/CompanyPolicy")
const OnboardingTemplate = require("../models/OnboardingTemplate")
const { actorId, isHrOrAdmin } = require("../services/onboardingService")

function fail(res, status, message) {
  return res.status(status).json({ success: false, message })
}

async function validateTemplateInput(body) {
  if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 120) {
    return "Template name is required and must be 120 characters or fewer"
  }
  if (body.department) {
    const department = await Department.findOne({ name: String(body.department).trim() }).select("_id")
    if (!department) return "Choose a department from the directory"
  }
  const probationDays = Number(body.probationDurationDays ?? 90)
  if (!Number.isInteger(probationDays) || probationDays < 1 || probationDays > 730) {
    return "Probation duration must be between 1 and 730 days"
  }
  if (!Array.isArray(body.requiredDocuments || []) || (body.requiredDocuments || []).length > 30) {
    return "Configure no more than 30 document categories"
  }
  const documentNames = new Set()
  for (const document of body.requiredDocuments || []) {
    const category = String(document?.category || "").trim()
    if (!category || category.length > 100 || documentNames.has(category.toLowerCase())) {
      return "Document categories must be unique and have a valid name"
    }
    documentNames.add(category.toLowerCase())
  }
  if (!Array.isArray(body.checklistTasks || []) || (body.checklistTasks || []).length > 100) {
    return "Configure no more than 100 checklist tasks"
  }
  const categories = ["HR", "IT", "Administration", "Manager", "Employee"]
  const roles = ["", "Admin", "HR", "Manager", "Employee", "IT"]
  for (const task of body.checklistTasks || []) {
    if (typeof task?.title !== "string" || !task.title.trim() || task.title.trim().length > 160) {
      return "Every checklist task needs a valid title"
    }
    if (!categories.includes(task.category) || !roles.includes(task.assignedRole || "")) {
      return "Choose a valid checklist category and responsible role"
    }
    if (!["Low", "Medium", "High", "Urgent"].includes(task.priority || "Medium")) {
      return "Choose a valid checklist priority"
    }
    const dueInDays = Number(task.dueInDays ?? 7)
    if (!Number.isInteger(dueInDays) || dueInDays < 0 || dueInDays > 730) {
      return "Checklist due date offset must be between 0 and 730 days"
    }
  }
  if (!Array.isArray(body.policies || []) || (body.policies || []).length > 50 ||
      !Array.isArray(body.trainingCourses || []) || (body.trainingCourses || []).length > 100) {
    return "Policy or training selection is invalid"
  }
  const policyIds = new Set()
  for (const item of body.policies || []) {
    if (!mongoose.Types.ObjectId.isValid(String(item?.policy || "")) ||
        policyIds.has(String(item.policy))) return "Choose valid, unique policies"
    policyIds.add(String(item.policy))
    const policy = await CompanyPolicy.findOne({ _id: item.policy, active: true }).select("_id")
    if (!policy && item.required !== false) return "Required policies must be active"
  }
  const courseIds = new Set()
  for (const item of body.trainingCourses || []) {
    if (!mongoose.Types.ObjectId.isValid(String(item?.course || "")) ||
        courseIds.has(String(item.course))) return "Choose valid, unique courses"
    courseIds.add(String(item.course))
    const course = await LearningCourse.findOne({ _id: item.course, status: "Published" }).select("_id")
    if (!course && item.mandatory !== false) return "Required courses must be published"
    const dueInDays = Number(item.dueInDays ?? 30)
    if (!Number.isInteger(dueInDays) || dueInDays < 1 || dueInDays > 730) {
      return "Training due date offset must be between 1 and 730 days"
    }
  }
  return null
}

function pickTemplate(body) {
  return {
    name: body.name.trim(),
    description: String(body.description || "").trim().slice(0, 1000),
    department: String(body.department || "").trim().slice(0, 100),
    designation: String(body.designation || "").trim().slice(0, 120),
    officeLocation: String(body.officeLocation || "").trim().slice(0, 160),
    probationDurationDays: Number(body.probationDurationDays ?? 90),
    collectBankDetails: body.collectBankDetails === true,
    requiredDocuments: (body.requiredDocuments || []).map((item) => ({
      category: item.category.trim(),
      required: item.required !== false
    })),
    policies: (body.policies || []).map((item) => ({
      policy: item.policy,
      required: item.required !== false
    })),
    trainingCourses: (body.trainingCourses || []).map((item) => ({
      course: item.course,
      mandatory: item.mandatory !== false,
      dueInDays: Number(item.dueInDays ?? 30)
    })),
    checklistTasks: (body.checklistTasks || []).map((item) => ({
      title: item.title.trim(),
      description: String(item.description || "").trim().slice(0, 1000),
      category: item.category,
      assignedRole: item.assignedRole || "",
      dueInDays: Number(item.dueInDays ?? 7),
      priority: item.priority || "Medium",
      mandatory: item.mandatory !== false
    }))
  }
}

exports.getTemplates = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can manage onboarding templates")
  try {
    const templates = await OnboardingTemplate.find()
      .populate("policies.policy", "title currentVersion active")
      .populate("trainingCourses.course", "courseId title status")
      .sort({ active: -1, department: 1, designation: 1, name: 1 })
      .limit(500)
    return res.json({ success: true, templates })
  } catch (error) {
    console.error("Onboarding templates error:", error.name)
    return fail(res, 500, "Unable to load onboarding templates")
  }
}

exports.createTemplate = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can manage onboarding templates")
  try {
    const validationError = await validateTemplateInput(req.body)
    if (validationError) return fail(res, 400, validationError)
    const values = pickTemplate(req.body)
    const duplicate = await OnboardingTemplate.findOne({
      name: values.name,
      department: values.department,
      designation: values.designation
    })
    if (duplicate) return fail(res, 409, "A template already exists for this name and scope")
    const template = await OnboardingTemplate.create({
      ...values,
      active: false,
      createdBy: actorId(req.user),
      updatedBy: actorId(req.user)
    })
    return res.status(201).json({ success: true, message: "Onboarding template created in inactive state", template })
  } catch (error) {
    if (error.name === "ValidationError") return fail(res, 400, "Enter valid onboarding template details")
    console.error("Create onboarding template error:", error.name)
    return fail(res, 500, "Unable to create onboarding template")
  }
}

exports.updateTemplate = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can manage onboarding templates")
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return fail(res, 400, "Invalid onboarding template ID")
    const template = await OnboardingTemplate.findById(req.params.id)
    if (!template) return fail(res, 404, "Onboarding template not found")
    const validationError = await validateTemplateInput(req.body)
    if (validationError) return fail(res, 400, validationError)
    const values = pickTemplate(req.body)
    const duplicate = await OnboardingTemplate.findOne({
      _id: { $ne: template._id },
      name: values.name,
      department: values.department,
      designation: values.designation
    })
    if (duplicate) return fail(res, 409, "A template already exists for this name and scope")
    Object.assign(template, values, { updatedBy: actorId(req.user) })
    await template.save()
    return res.json({ success: true, message: "Template updated; existing onboarding records retain their original snapshot", template })
  } catch (error) {
    if (error.name === "ValidationError") return fail(res, 400, "Enter valid onboarding template details")
    console.error("Update onboarding template error:", error.name)
    return fail(res, 500, "Unable to update onboarding template")
  }
}

exports.changeTemplateStatus = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can activate onboarding templates")
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id) || typeof req.body.active !== "boolean") {
      return fail(res, 400, "Provide a valid template ID and active state")
    }
    const template = await OnboardingTemplate.findById(req.params.id)
    if (!template) return fail(res, 404, "Onboarding template not found")
    if (req.body.active) {
      const duplicateActive = await OnboardingTemplate.findOne({
        _id: { $ne: template._id },
        active: true,
        department: template.department,
        designation: template.designation
      })
      if (duplicateActive) return fail(res, 409, "Deactivate the existing template for this department and designation first")
    }
    template.active = req.body.active
    template.updatedBy = actorId(req.user)
    await template.save()
    return res.json({ success: true, message: `Template ${template.active ? "activated" : "deactivated"}` })
  } catch (error) {
    console.error("Template status error:", error.name)
    return fail(res, 400, "Unable to update template status")
  }
}

