const mongoose = require("mongoose")
const Department = require("../models/Department")
const ExitClearance = require("../models/ExitClearance")
const ExitInterview = require("../models/ExitInterview")
const FinalSettlement = require("../models/FinalSettlement")
const KnowledgeTransfer = require("../models/KnowledgeTransfer")
const Offboarding = require("../models/Offboarding")
const OffboardingConfig = require("../models/OffboardingConfig")
const ProbationReview = require("../models/ProbationReview")
const Task = require("../models/Task")
const User = require("../models/User")
const {
  calculateNoticePeriod,
  calculateNoticeProgress,
  canTransition,
  EXIT_TYPES,
  isValidDate,
  resolveNoticeRule,
  validateResignation
} = require("../utils/offboardingRules")
const {
  findReportingManager,
  hasOffboardingAccess,
  isAuthorizedManager,
  isEmployeeSelf,
  sanitizeOffboarding
} = require("../services/offboardingAccess")
const { getIndiaDate } = require("../utils/attendanceTime")

const DEFAULT_CLEARANCE_TEMPLATES = [
  { name: "Return company equipment and access items", department: "IT", responsibleRole: "HR" },
  { name: "Review payroll and company advances", department: "Finance", responsibleRole: "HR" },
  { name: "Complete knowledge transfer and handover", department: "Manager", responsibleRole: "Manager" },
  { name: "Complete employee records and exit documents", department: "HR", responsibleRole: "HR" }
]

function actorId(req) {
  return req.user._id
}

function appendHistory(exit, req, action, comments = "", nextStatus) {
  const previousStatus = exit.status
  if (nextStatus && !canTransition(previousStatus, nextStatus)) {
    const error = new Error(`Invalid offboarding status transition: ${previousStatus} to ${nextStatus}`)
    error.status = 409
    throw error
  }
  if (nextStatus) exit.status = nextStatus
  exit.history.push({
    actor: actorId(req),
    action,
    fromStatus: previousStatus,
    toStatus: nextStatus || previousStatus,
    comments: String(comments || "").trim().slice(0, 2000)
  })
}

function sendError(res, error, fallback = "Unable to complete offboarding request") {
  if (error.status) {
    return res.status(error.status).json({ success: false, message: error.message })
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({ success: false, message: "Invalid offboarding details" })
  }
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: "An active offboarding record already exists" })
  }
  console.error("Offboarding request error:", error.name)
  return res.status(500).json({ success: false, message: fallback })
}

function assertObjectId(value, message = "Invalid record identifier") {
  if (!mongoose.isValidObjectId(value)) {
    const error = new Error(message)
    error.status = 400
    throw error
  }
}

async function loadExit(id) {
  assertObjectId(id)
  const exit = await Offboarding.findById(id)
  if (!exit) {
    const error = new Error("Offboarding record not found")
    error.status = 404
    throw error
  }
  return exit
}

function assertAccess(req, res, exit) {
  if (!hasOffboardingAccess(req.user, exit)) {
    res.status(403).json({ success: false, message: "You are not authorized to access this offboarding record" })
    return false
  }
  return true
}

function getFilterForUser(user) {
  if (user.role === "Manager") return { reportingManager: user._id }
  if (user.role === "Employee") return { employee: user._id }
  return {}
}

function makeEmployeeSnapshot(employee) {
  return {
    name: employee.name,
    employeeId: employee.employeeId || "",
    email: employee.email,
    department: employee.department || "",
    designation: employee.designation || "",
    employmentType: employee.employmentType || "",
    joiningDate: employee.joiningDate || undefined
  }
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

async function getProbationState(employeeId) {
  const probation = await ProbationReview.findOne({
    employee: employeeId,
    status: { $in: ["Upcoming", "Under Probation", "Pending Review", "Extended"] }
  }).select("_id")
  return Boolean(probation)
}

async function getNoticeRule(employee, resignationDate) {
  const config = await OffboardingConfig.findOne({ key: "default" }).lean()
  const probation = await getProbationState(employee._id)
  const resolved = resolveNoticeRule(config?.noticeRules || [], {
    department: employee.department || "",
    employmentType: employee.employmentType || "",
    probation
  })
  if (resolved.error) {
    const error = new Error(resolved.error)
    error.status = 409
    throw error
  }
  const rule = { ...resolved.rule }
  const calendar = await require("../models/Holiday").calendar(employee.department, resignationDate, undefined, employee.employeeId)
  rule.holidayDates = [...new Set([...(rule.holidayDates || []), ...calendar.holidays])]
  const startDate = rule.countStartDate ? resignationDate : addDays(resignationDate, 1)
  const calculation = calculateNoticePeriod({
    startDate,
    noticeDays: rule.noticeDays,
    calendarType: rule.calendarType,
    weekendDays: rule.nonWorkingWeekdays,
    holidays: rule.holidayDates || [],
    countStartDate: true
  })
  if (calculation.error) {
    const error = new Error(calculation.error)
    error.status = 409
    throw error
  }
  return {
    rule,
    noticeStartDate: startDate,
    proposedLastWorkingDate: calculation.lastWorkingDate
  }
}

function getDefaultTemplates(config, exitType) {
  const configured = (config?.clearanceTemplates || []).filter((item) =>
    item.active !== false && (!item.exitTypes?.length || item.exitTypes.includes(exitType))
  )
  return configured.length ? configured : DEFAULT_CLEARANCE_TEMPLATES.map((item) => ({
    ...item,
    dueOffsetDays: 0,
    required: true
  }))
}

async function createSupportingRecords(exit, employee, req, config) {
  const templates = getDefaultTemplates(config, exit.exitType)
  const items = templates.map((template) => ({
    name: template.name,
    department: template.department,
    responsibleRole: template.responsibleRole,
    responsibleUser: template.responsibleRole === "Manager" ? exit.reportingManager : undefined,
    required: template.required !== false,
    dueDate: template.dueOffsetDays
      ? addDays(exit.notice.proposedLastWorkingDate, template.dueOffsetDays)
      : exit.notice.proposedLastWorkingDate,
    status: "Pending"
  }))
  await Promise.all([
    ExitClearance.updateOne(
      { offboarding: exit._id },
      { $setOnInsert: { offboarding: exit._id, employee: employee._id, items } },
      { upsert: true }
    ),
    KnowledgeTransfer.updateOne(
      { offboarding: exit._id },
      { $setOnInsert: { offboarding: exit._id, employee: employee._id, items: [] } },
      { upsert: true }
    ),
    ExitInterview.updateOne(
      { offboarding: exit._id },
      {
        $setOnInsert: {
          offboarding: exit._id,
          employee: employee._id,
          status: "Not Scheduled",
          responses: (config?.exitInterviewQuestions || [])
            .filter((question) => question.active !== false)
            .map(({ question, category, required }) => ({ question, category, required, answer: "" }))
        }
      },
      { upsert: true }
    )
  ])
}

const getOptions = async (req, res) => {
  try {
    const [departments, managers, interviewers] = await Promise.all([
      Department.find().select("name").sort({ name: 1 }).lean(),
      User.find({ role: "Manager", isActive: true, isDeleted: { $ne: true } })
        .select("name employeeId department designation")
        .sort({ name: 1 })
        .lean(),
      User.find({ role: { $in: ["Admin", "HR", "Manager"] }, isActive: true, isDeleted: { $ne: true } })
        .select("name employeeId department designation role")
        .sort({ name: 1 })
        .lean()
    ])
    res.status(200).json({ success: true, departments, managers, interviewers })
  } catch (error) {
    sendError(res, error, "Unable to load offboarding options")
  }
}

const getConfiguration = async (req, res) => {
  try {
    const config = await OffboardingConfig.findOne({ key: "default" }).lean()
    res.status(200).json({
      success: true,
      configuration: config || {
        noticeRules: [],
        clearanceTemplates: [],
        exitInterviewQuestions: [],
        documentRetentionYears: null,
        holidaysLastConfiguredAt: null
      },
      defaultClearanceTemplates: DEFAULT_CLEARANCE_TEMPLATES
    })
  } catch (error) {
    sendError(res, error, "Unable to load offboarding configuration")
  }
}

const updateConfiguration = async (req, res) => {
  try {
    const { noticeRules, clearanceTemplates, exitInterviewQuestions, documentRetentionYears } = req.body
    if (!Array.isArray(noticeRules) || !Array.isArray(clearanceTemplates) ||
        !Array.isArray(exitInterviewQuestions)) {
      return res.status(400).json({
        success: false,
        message: "Notice rules, clearance templates, and exit interview questions must be arrays"
      })
    }
    if (noticeRules.length > 100 || clearanceTemplates.length > 100 ||
        exitInterviewQuestions.length > 100) {
      return res.status(400).json({ success: false, message: "Configuration is limited to 100 items per section" })
    }
    const departments = new Set((await Department.find().select("name").lean()).map((item) => item.name))
    const employmentTypes = new Set(["Full Time", "Part Time", "Intern", "Contract"])
    const activeRuleSignatures = new Set()
    for (const rule of noticeRules) {
      if (rule.department && !departments.has(rule.department)) {
        return res.status(400).json({ success: false, message: `Notice policy references an unknown department: ${rule.department}` })
      }
      if (rule.employmentType && !employmentTypes.has(rule.employmentType)) {
        return res.status(400).json({ success: false, message: "Notice policy references an invalid employment type" })
      }
      if (rule.probation !== null && typeof rule.probation !== "boolean") {
        return res.status(400).json({ success: false, message: "Probation policy must be true, false, or all" })
      }
      if (!Number.isInteger(rule.noticeDays) || rule.noticeDays < 1 || rule.noticeDays > 730 ||
          !["Calendar Days", "Working Days"].includes(rule.calendarType) ||
          typeof rule.countStartDate !== "boolean" ||
          !Array.isArray(rule.nonWorkingWeekdays) ||
          rule.nonWorkingWeekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6) ||
          !Array.isArray(rule.holidayDates) ||
          rule.holidayDates.some((date) => !isValidDate(date))) {
        return res.status(400).json({ success: false, message: "A notice rule contains invalid day, calendar, weekend, or holiday configuration" })
      }
      const signature = JSON.stringify([rule.department || "", rule.employmentType || "", rule.probation ?? null])
      if (rule.active !== false && activeRuleSignatures.has(signature)) {
        return res.status(409).json({ success: false, message: "Remove duplicate active notice rules with the same scope" })
      }
      if (rule.active !== false) activeRuleSignatures.add(signature)
    }
    for (const template of clearanceTemplates) {
      if (template.exitTypes && template.exitTypes.some((type) => !EXIT_TYPES.includes(type))) {
        return res.status(400).json({ success: false, message: "Clearance template references an invalid exit type" })
      }
    }
    const config = await OffboardingConfig.findOneAndUpdate(
      { key: "default" },
      {
        $set: {
          noticeRules,
          clearanceTemplates,
          exitInterviewQuestions,
          documentRetentionYears,
          holidaysLastConfiguredAt: new Date(),
          updatedBy: actorId(req)
        }
      },
      { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
    )
    res.status(200).json({ success: true, configuration: config })
  } catch (error) {
    sendError(res, error, "Unable to save offboarding configuration")
  }
}

const getDashboard = async (req, res) => {
  try {
    const scope = getFilterForUser(req.user)
    const today = getIndiaDate()
    const date = new Date(`${today}T00:00:00.000Z`)
    const nextThirtyDays = new Date(date)
    nextThirtyDays.setUTCDate(nextThirtyDays.getUTCDate() + 30)
    const from = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 5, 1))
    const fromIso = from.toISOString().slice(0, 10)
    const toIso = nextThirtyDays.toISOString().slice(0, 10)
    const currentMonth = today.slice(0, 7)
    const [activeCases, pendingApprovals, upcomingExits, allCases, settlementCount] =
      await Promise.all([
        Offboarding.countDocuments({ ...scope, active: true }),
        Offboarding.countDocuments({
          ...scope,
          active: true,
          status: { $in: ["Submitted", "Manager Review", "HR Review", "Changes Requested", "Withdrawal Requested"] }
        }),
        Offboarding.countDocuments({
          ...scope,
          active: true,
          "notice.confirmedLastWorkingDate": { $gte: today, $lte: toIso }
        }),
        Offboarding.find({
          ...scope,
          $or: [
            { active: true },
            { "notice.confirmedLastWorkingDate": { $gte: fromIso, $lte: today } }
          ]
        }).select("status employeeSnapshot.department resignationDate notice confirmedExitDate createdAt").lean(),
        ["Admin", "HR"].includes(req.user.role)
          ? FinalSettlement.countDocuments({
              status: { $in: ["Draft", "Under Verification", "Pending Approval", "Disputed"] }
            })
          : Promise.resolve(null)
      ])

    const clearanceDocs = allCases.length
      ? await ExitClearance.find({ offboarding: { $in: allCases.map((item) => item._id) } })
        .select("offboarding items")
        .lean()
      : []
    const visibleClearance = clearanceDocs.flatMap((record) => record.items || [])
    const monthlyDepartures = new Map()
    for (let monthOffset = 5; monthOffset >= 0; monthOffset -= 1) {
      const monthDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - monthOffset, 1))
      monthlyDepartures.set(monthDate.toISOString().slice(0, 7), 0)
    }
    const departments = new Map()
    const statuses = new Map()
    let activeNoticeDays = 0
    let activeNoticeCount = 0
    for (const exit of allCases) {
      statuses.set(exit.status, (statuses.get(exit.status) || 0) + 1)
      const department = exit.employeeSnapshot?.department || "Unassigned"
      departments.set(department, (departments.get(department) || 0) + 1)
      const endDate = exit.confirmedExitDate || exit.notice?.confirmedLastWorkingDate
      if (endDate && endDate.slice(0, 7) === currentMonth && !exit.active) {
        monthlyDepartures.set(currentMonth, (monthlyDepartures.get(currentMonth) || 0) + 1)
      } else if (exit.active && exit.notice?.noticeDays) {
        activeNoticeDays += exit.notice.noticeDays
        activeNoticeCount += 1
      }
    }
    const clearanceByStatus = new Map()
    for (const item of visibleClearance) {
      clearanceByStatus.set(item.status, (clearanceByStatus.get(item.status) || 0) + 1)
    }
    res.status(200).json({
      success: true,
      metrics: {
        activeCases,
        pendingApprovals,
        upcomingExits,
        outstandingClearances: visibleClearance.filter((item) => item.required && !["Cleared", "Not Applicable"].includes(item.status)).length,
        settlementsAwaitingReview: settlementCount,
        averageConfiguredNoticeDays: activeNoticeCount ? Math.round(activeNoticeDays / activeNoticeCount) : null,
        departuresThisMonth: monthlyDepartures.get(currentMonth) || 0
      },
      charts: {
        monthlyDepartures: Array.from(monthlyDepartures, ([month, value]) => ({ month, value })),
        departmentExits: Array.from(departments, ([department, value]) => ({ department, value })),
        statusDistribution: Array.from(statuses, ([status, value]) => ({ status, value })),
        clearanceStatusDistribution: Array.from(clearanceByStatus, ([status, value]) => ({ status, value }))
      }
    })
  } catch (error) {
    sendError(res, error, "Unable to load offboarding dashboard")
  }
}

const listOffboardings = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10))
    const filter = { ...getFilterForUser(req.user) }
    const search = String(req.query.search || "").trim().slice(0, 100)
    const status = String(req.query.status || "")
    const department = String(req.query.department || "")
    if (status && status !== "All") filter.status = status
    if (department && department !== "All") filter["employeeSnapshot.department"] = department
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      filter.$or = [
        { "employeeSnapshot.name": { $regex: escaped, $options: "i" } },
        { "employeeSnapshot.employeeId": { $regex: escaped, $options: "i" } },
        { "employeeSnapshot.department": { $regex: escaped, $options: "i" } }
      ]
    }
    const sortFields = ["createdAt", "resignationDate", "status", "confirmedExitDate"]
    const sort = sortFields.includes(req.query.sort) ? req.query.sort : "createdAt"
    const order = req.query.order === "asc" ? 1 : -1
    const [total, records] = await Promise.all([
      Offboarding.countDocuments(filter),
      Offboarding.find(filter).sort({ [sort]: order, _id: 1 }).skip((page - 1) * limit).limit(limit).lean()
    ])
    res.status(200).json({
      success: true,
      records: records.map((record) => sanitizeOffboarding(record, req.user.role)),
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    })
  } catch (error) {
    sendError(res, error, "Unable to load offboarding records")
  }
}

const getReports = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25))
    const filter = { ...getFilterForUser(req.user) }
    const status = String(req.query.status || "")
    const department = String(req.query.department || "")
    const from = String(req.query.from || "")
    const to = String(req.query.to || "")
    if (status && status !== "All") filter.status = status
    if (department && department !== "All") filter["employeeSnapshot.department"] = department
    if (from && !isValidDate(from)) return res.status(400).json({ success: false, message: "Invalid report start date" })
    if (to && !isValidDate(to)) return res.status(400).json({ success: false, message: "Invalid report end date" })
    if (from || to) {
      filter.resignationDate = {}
      if (from) filter.resignationDate.$gte = from
      if (to) filter.resignationDate.$lte = to
    }
    const [total, records, byStatus, byDepartment] = await Promise.all([
      Offboarding.countDocuments(filter),
      Offboarding.find(filter)
        .select("employeeSnapshot exitType reason status resignationDate notice confirmedExitDate createdAt completedAt active")
        .sort({ resignationDate: -1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Offboarding.aggregate([
        { $match: filter },
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } }
      ]),
      Offboarding.aggregate([
        { $match: filter },
        { $group: { _id: "$employeeSnapshot.department", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } }
      ])
    ])
    res.status(200).json({
      success: true,
      records,
      summaries: {
        byStatus: byStatus.map((item) => ({ status: item._id, count: item.count })),
        byDepartment: byDepartment.map((item) => ({ department: item._id || "Unassigned", count: item.count }))
      },
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    })
  } catch (error) {
    sendError(res, error, "Unable to generate offboarding reports")
  }
}

const getMyOffboarding = async (req, res) => {
  try {
    const exit = await Offboarding.findOne({ employee: req.user._id, active: true }).sort({ createdAt: -1 })
    if (!exit) return res.status(200).json({ success: true, record: null })
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to load your offboarding request")
  }
}

const getOffboarding = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    const record = sanitizeOffboarding(exit, req.user.role)
    res.status(200).json({ success: true, record })
  } catch (error) {
    sendError(res, error, "Unable to load offboarding record")
  }
}

const createOffboarding = async (req, res) => {
  try {
    const input = {
      exitType: req.body.exitType,
      reason: req.body.reason,
      resignationDate: req.body.resignationDate,
      remarks: req.body.remarks || "",
      earlyReleaseRequest: req.body.earlyReleaseRequest === true,
      earlyReleaseReason: String(req.body.earlyReleaseReason || "").trim(),
      handoverInformation: req.body.handoverInformation || ""
    }
    const validationError = validateResignation(input)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    if (req.user.role === "Employee" && input.exitType !== "Voluntary Resignation") {
      return res.status(403).json({ success: false, message: "Employees may submit voluntary resignation requests only" })
    }
    if (input.resignationDate > getIndiaDate()) {
      return res.status(400).json({ success: false, message: "Resignation date cannot be in the future" })
    }
    let employee
    if (req.user.role === "Employee") {
      employee = await User.findOne({
        _id: req.user._id,
        role: "Employee",
        isActive: true,
        isDeleted: { $ne: true }
      }).select("name employeeId email department designation employmentType joiningDate")
    } else {
      if (!req.body.employeeId || !mongoose.isValidObjectId(req.body.employeeId)) {
        return res.status(400).json({ success: false, message: "Select an employee" })
      }
      employee = await User.findOne({
        _id: req.body.employeeId,
        role: "Employee",
        isActive: true,
        isDeleted: { $ne: true }
      }).select("name employeeId email department designation employmentType joiningDate")
    }
    if (!employee) return res.status(404).json({ success: false, message: "Active employee not found" })
    const manager = await findReportingManager(employee)
    const exit = await Offboarding.create({
      employee: employee._id,
      employeeSnapshot: makeEmployeeSnapshot(employee),
      reportingManager: manager,
      exitType: input.exitType,
      reason: input.reason,
      remarks: input.remarks,
      resignationDate: input.resignationDate,
      status: "Draft",
      active: true,
      notice: {
        earlyReleaseRequested: input.earlyReleaseRequest,
        earlyReleaseRequestedBy: input.earlyReleaseRequest ? actorId(req) : undefined,
        earlyReleaseRequestedAt: input.earlyReleaseRequest ? new Date() : undefined,
        earlyReleaseReason: input.earlyReleaseReason
      },
      handoverInformation: input.handoverInformation,
      createdBy: actorId(req),
      history: [{
        actor: actorId(req),
        action: "Offboarding request drafted",
        fromStatus: "Draft",
        toStatus: "Draft"
      }]
    })
    res.status(201).json({
      success: true,
      message: "Offboarding request saved as a draft",
      record: sanitizeOffboarding(exit, req.user.role)
    })
  } catch (error) {
    sendError(res, error)
  }
}

const updateDraft = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!isEmployeeSelf(req.user, exit) ||
        !["Draft", "Changes Requested"].includes(exit.status)) {
      return res.status(403).json({ success: false, message: "Only the employee may update their draft or returned request" })
    }
    const input = {
      exitType: req.body.exitType,
      reason: req.body.reason,
      resignationDate: req.body.resignationDate,
      remarks: req.body.remarks || "",
      earlyReleaseRequest: req.body.earlyReleaseRequest === true,
      earlyReleaseReason: String(req.body.earlyReleaseReason || "").trim(),
      handoverInformation: req.body.handoverInformation || ""
    }
    const validationError = validateResignation(input)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    if (exit.exitType !== "Voluntary Resignation" || input.exitType !== "Voluntary Resignation") {
      return res.status(403).json({ success: false, message: "This request type cannot be changed by an employee" })
    }
    if (input.resignationDate > getIndiaDate()) {
      return res.status(400).json({ success: false, message: "Resignation date cannot be in the future" })
    }
    exit.exitType = input.exitType
    exit.reason = input.reason
    exit.resignationDate = input.resignationDate
    exit.remarks = input.remarks
    exit.handoverInformation = input.handoverInformation
    exit.notice.earlyReleaseRequested = input.earlyReleaseRequest
    exit.notice.earlyReleaseReason = input.earlyReleaseReason
    if (input.earlyReleaseRequest) {
      exit.notice.earlyReleaseRequestedBy = actorId(req)
      exit.notice.earlyReleaseRequestedAt = new Date()
    }
    appendHistory(exit, req, "Employee updated offboarding request")
    await exit.save()
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to update offboarding request")
  }
}

const submitOffboarding = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    const employeeSubmittingOwn = isEmployeeSelf(req.user, exit)
    const authorizedInitiator = ["Admin", "HR"].includes(req.user.role) &&
      String(exit.createdBy) === String(actorId(req))
    if ((!employeeSubmittingOwn && !authorizedInitiator) ||
        !["Draft", "Changes Requested"].includes(exit.status)) {
      return res.status(403).json({ success: false, message: "Only the employee or authorized HR initiator may submit this draft" })
    }
    if (exit.resignationDate > getIndiaDate()) {
      return res.status(400).json({ success: false, message: "Resignation date cannot be in the future" })
    }
    if (req.body.earlyReleaseRequest === true &&
        String(req.body.earlyReleaseReason || exit.notice.earlyReleaseReason || "").trim().length < 8) {
      return res.status(400).json({ success: false, message: "Provide an early-release reason before submitting" })
    }
    const employee = await User.findOne({
      _id: exit.employee,
      role: "Employee",
      isActive: true,
      isDeleted: { $ne: true }
    }).select("name employeeId email department designation employmentType joiningDate")
    if (!employee) return res.status(409).json({ success: false, message: "Employee account is unavailable" })
    const { rule, noticeStartDate, proposedLastWorkingDate } =
      await getNoticeRule(employee, exit.resignationDate)
    exit.notice = {
      ruleId: rule._id,
      calendarType: rule.calendarType,
      noticeDays: rule.noticeDays,
      countStartDate: rule.countStartDate,
      nonWorkingWeekdays: rule.nonWorkingWeekdays,
      holidayDates: rule.holidayDates || [],
      noticeStartDate,
      proposedLastWorkingDate,
      earlyReleaseRequested: req.body.earlyReleaseRequest === true ||
        exit.notice.earlyReleaseRequested === true,
      earlyReleaseReason: String(req.body.earlyReleaseReason || exit.notice.earlyReleaseReason || "").trim(),
      earlyReleaseDecision: "Pending"
    }
    exit.employeeSnapshot = makeEmployeeSnapshot(employee)
    const config = await OffboardingConfig.findOne({ key: "default" }).lean()
    await createSupportingRecords(exit, employee, req, config)
    const nextStatus = "Submitted"
    appendHistory(
      exit,
      req,
      employeeSubmittingOwn ? "Employee submitted resignation" : "HR submitted separation request",
      "",
      nextStatus
    )
    await exit.save()
    res.status(200).json({
      success: true,
      message: "Offboarding request submitted for approval",
      record: sanitizeOffboarding(exit, req.user.role)
    })
  } catch (error) {
    sendError(res, error, "Unable to submit offboarding request")
  }
}

const cancelDraft = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    const employeeOwner = isEmployeeSelf(req.user, exit)
    const initiator = ["Admin", "HR"].includes(req.user.role) &&
      String(exit.createdBy) === String(actorId(req))
    if ((!employeeOwner && !initiator) ||
        !["Draft", "Changes Requested"].includes(exit.status)) {
      return res.status(403).json({ success: false, message: "Only the employee or authorized initiator may cancel an unsubmitted request" })
    }
    const reason = String(req.body.reason || "").trim()
    if (reason.length < 5 || reason.length > 1000) {
      return res.status(400).json({ success: false, message: "Provide a cancellation reason between 5 and 1000 characters" })
    }
    appendHistory(exit, req, "Offboarding draft cancelled", reason, "Cancelled")
    exit.active = false
    await exit.save()
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to cancel offboarding draft")
  }
}

const managerReview = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!isAuthorizedManager(req.user, exit) || !["Submitted", "Manager Review"].includes(exit.status)) {
      return res.status(403).json({ success: false, message: "You are not assigned to review this offboarding request" })
    }
    const decision = req.body.decision
    const comments = String(req.body.comments || "").trim()
    if (!["Approved", "Changes Requested"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Choose Approved or Changes Requested" })
    }
    if (decision === "Changes Requested" && comments.length < 8) {
      return res.status(400).json({ success: false, message: "Explain the requested changes" })
    }
    const recommendedDate = String(req.body.managerRecommendedDate || "").trim()
    if (recommendedDate &&
        (!isValidDate(recommendedDate) || recommendedDate < exit.resignationDate)) {
      return res.status(400).json({ success: false, message: "Enter a valid manager-recommended last working date" })
    }
    exit.managerDecision = { status: decision, comments, decidedBy: actorId(req), decidedAt: new Date() }
    exit.notice.managerRecommendedDate = recommendedDate || undefined
    exit.notice.managerRecommendation = comments
    const nextStatus = decision === "Approved" ? "HR Review" : "Changes Requested"
    appendHistory(exit, req, `Manager ${decision.toLowerCase()} resignation`, comments, nextStatus)
    await exit.save()
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to review offboarding request")
  }
}

const hrReview = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!["Admin", "HR"].includes(req.user.role) ||
        !["Submitted", "HR Review", "Manager Review"].includes(exit.status)) {
      return res.status(403).json({ success: false, message: "This request is not ready for HR review" })
    }
    if (exit.status === "Submitted" && exit.reportingManager &&
        exit.managerDecision.status !== "Approved") {
      const assignedManager = await User.findById(exit.reportingManager).select("isActive isDeleted")
      if (assignedManager?.isActive && !assignedManager.isDeleted) {
        return res.status(409).json({ success: false, message: "The assigned manager must review this request before HR approval" })
      }
      if (String(req.body.comments || "").trim().length < 8) {
        return res.status(400).json({ success: false, message: "Document why HR is bypassing the unavailable manager review" })
      }
      exit.managerReviewBypass = {
        reason: String(req.body.comments).trim(),
        decidedBy: actorId(req),
        decidedAt: new Date()
      }
    }
    const decision = req.body.decision
    const comments = String(req.body.comments || "").trim()
    if (!["Approved", "Changes Requested"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Choose Approved or Changes Requested" })
    }
    if (decision === "Changes Requested" && comments.length < 8) {
      return res.status(400).json({ success: false, message: "Explain the requested changes" })
    }
    exit.hrDecision = { status: decision, comments, decidedBy: actorId(req), decidedAt: new Date() }
    let nextStatus = "Changes Requested"
    if (decision === "Approved") {
      const confirmedDate = String(
        req.body.confirmedLastWorkingDate ||
        exit.notice.managerRecommendedDate ||
        exit.notice.proposedLastWorkingDate ||
        ""
      )
      const overrideReason = String(req.body.overrideReason || "").trim()
      if (!isValidDate(confirmedDate) || confirmedDate < exit.resignationDate) {
        return res.status(400).json({ success: false, message: "Enter a valid confirmed last working date" })
      }
      if (confirmedDate !== exit.notice.proposedLastWorkingDate && overrideReason.length < 20) {
        return res.status(400).json({ success: false, message: "A documented reason of at least 20 characters is required to override the configured notice date" })
      }
      exit.notice.confirmedLastWorkingDate = confirmedDate
      exit.notice.overrideReason = confirmedDate === exit.notice.proposedLastWorkingDate ? "" : overrideReason
      nextStatus = exit.notice.earlyReleaseRequested ? "HR Review" : "Notice Period"
      if (exit.notice.earlyReleaseRequested) {
        exit.notice.earlyReleaseDecision = "Pending"
        exit.notice.statusBeforeEarlyRelease = "Notice Period"
        nextStatus = "Early Release Requested"
      }
    }
    appendHistory(exit, req, `HR ${decision.toLowerCase()} resignation`, comments, nextStatus)
    await exit.save()
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to complete HR review")
  }
}

const requestWithdrawal = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!isEmployeeSelf(req.user, exit)) {
      return res.status(403).json({ success: false, message: "Only the employee may request withdrawal" })
    }
    if (!["Submitted", "Manager Review", "HR Review", "Notice Period", "Changes Requested"].includes(exit.status)) {
      return res.status(409).json({ success: false, message: "Withdrawal is unavailable at this workflow stage" })
    }
    const reason = String(req.body.reason || "").trim()
    if (reason.length < 8 || reason.length > 1000) {
      return res.status(400).json({ success: false, message: "Provide a withdrawal reason between 8 and 1000 characters" })
    }
    exit.statusBeforeWithdrawal = exit.status
    exit.requestedWithdrawal = { reason, requestedBy: actorId(req), requestedAt: new Date() }
    appendHistory(exit, req, "Employee requested resignation withdrawal", reason, "Withdrawal Requested")
    await exit.save()
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to request withdrawal")
  }
}

const decideWithdrawal = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!["Admin", "HR"].includes(req.user.role) || exit.status !== "Withdrawal Requested") {
      return res.status(403).json({ success: false, message: "You are not authorized to decide this withdrawal" })
    }
    const decision = req.body.decision
    const comments = String(req.body.comments || "").trim()
    if (!["Approved", "Declined"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Choose Approved or Declined" })
    }
    if (decision === "Declined" && comments.length < 8) {
      return res.status(400).json({ success: false, message: "Explain why the withdrawal was declined" })
    }
    exit.requestedWithdrawal.decision = decision
    exit.requestedWithdrawal.decidedBy = actorId(req)
    exit.requestedWithdrawal.decisionAt = new Date()
    if (decision === "Approved") {
      exit.active = false
      appendHistory(exit, req, "HR approved resignation withdrawal", comments, "Withdrawn")
    } else {
      const restoredStatus = exit.statusBeforeWithdrawal || "Submitted"
      exit.statusBeforeWithdrawal = undefined
      appendHistory(exit, req, "HR declined resignation withdrawal", comments, restoredStatus)
    }
    await exit.save()
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to decide withdrawal")
  }
}

const requestEarlyRelease = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!isEmployeeSelf(req.user, exit) || !["Notice Period", "Clearance In Progress"].includes(exit.status)) {
      return res.status(403).json({ success: false, message: "Only the employee may request early release during notice" })
    }
    const reason = String(req.body.reason || "").trim()
    if (reason.length < 8 || reason.length > 1000) {
      return res.status(400).json({ success: false, message: "Provide an early-release reason between 8 and 1000 characters" })
    }
    exit.notice.statusBeforeEarlyRelease = exit.status
    exit.notice.earlyReleaseRequested = true
    exit.notice.earlyReleaseRequestedBy = actorId(req)
    exit.notice.earlyReleaseRequestedAt = new Date()
    exit.notice.earlyReleaseReason = reason
    appendHistory(exit, req, "Employee requested early release", reason, "Early Release Requested")
    await exit.save()
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to request early release")
  }
}

const requestNoticeBuyout = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!isEmployeeSelf(req.user, exit) || exit.status !== "Notice Period") {
      return res.status(403).json({ success: false, message: "Only the exiting employee may request a notice buyout during notice" })
    }
    if (exit.notice.buyoutRequested) {
      return res.status(409).json({ success: false, message: "A notice buyout request is already recorded" })
    }
    const reason = String(req.body.reason || "").trim()
    if (reason.length < 8 || reason.length > 1000) {
      return res.status(400).json({ success: false, message: "Provide a notice buyout reason between 8 and 1000 characters" })
    }
    exit.notice.buyoutRequested = true
    exit.notice.buyoutReason = reason
    exit.notice.buyoutDecision = "Pending"
    appendHistory(exit, req, "Employee requested notice buyout", reason)
    await exit.save()
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to request notice buyout")
  }
}

const decideNoticeBuyout = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!["Admin", "HR"].includes(req.user.role) || !exit.notice.buyoutRequested ||
        exit.notice.buyoutDecision !== "Pending") {
      return res.status(403).json({ success: false, message: "No pending notice buyout request is available for HR decision" })
    }
    const decision = req.body.decision
    const comments = String(req.body.comments || "").trim()
    if (!["Approved", "Declined"].includes(decision) || comments.length < 8 || comments.length > 2000) {
      return res.status(400).json({ success: false, message: "Choose an outcome and document at least 8 characters of reasoning" })
    }
    exit.notice.buyoutDecision = decision
    exit.notice.buyoutDecisionBy = actorId(req)
    exit.notice.buyoutDecisionAt = new Date()
    appendHistory(exit, req, `HR ${decision.toLowerCase()} notice buyout request`, comments)
    await exit.save()
    res.status(200).json({
      success: true,
      message: "Notice buyout decision recorded. No amount was calculated or payroll changed.",
      record: sanitizeOffboarding(exit, req.user.role)
    })
  } catch (error) {
    sendError(res, error, "Unable to decide notice buyout")
  }
}

const decideEarlyRelease = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!["Admin", "HR"].includes(req.user.role) || exit.status !== "Early Release Requested") {
      return res.status(403).json({ success: false, message: "You are not authorized to decide this early-release request" })
    }
    const decision = req.body.decision
    const comments = String(req.body.comments || "").trim()
    const date = String(req.body.confirmedLastWorkingDate || "")
    if (!["Approved", "Declined"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Choose Approved or Declined" })
    }
    if (comments.length < 8) {
      return res.status(400).json({ success: false, message: "Document the reason for the decision" })
    }
    if (decision === "Approved" && (!isValidDate(date) || date < exit.resignationDate ||
        date > exit.notice.confirmedLastWorkingDate)) {
      return res.status(400).json({ success: false, message: "Enter a valid earlier date no later than the currently confirmed last working date" })
    }
    exit.notice.earlyReleaseDecision = decision
    exit.notice.decisionBy = actorId(req)
    exit.notice.decisionAt = new Date()
    if (decision === "Approved") {
      exit.notice.confirmedLastWorkingDate = date
      exit.notice.overrideReason = comments
    }
    const restoredStatus = exit.notice.statusBeforeEarlyRelease || "Notice Period"
    exit.notice.statusBeforeEarlyRelease = undefined
    appendHistory(exit, req, `HR ${decision.toLowerCase()} early release`, comments, restoredStatus)
    await exit.save()
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to decide early release")
  }
}

const getNoticeProgress = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!exit.notice?.noticeStartDate || !exit.notice?.confirmedLastWorkingDate) {
      return res.status(200).json({ success: true, progress: null })
    }
    const progress = calculateNoticeProgress({
      startDate: exit.notice.noticeStartDate,
      lastWorkingDate: exit.notice.confirmedLastWorkingDate,
      currentDate: getIndiaDate(),
      calendarType: exit.notice.calendarType,
      weekendDays: exit.notice.nonWorkingWeekdays,
      holidays: exit.notice.holidayDates
    })
    res.status(200).json({ success: true, progress })
  } catch (error) {
    sendError(res, error, "Unable to calculate notice progress")
  }
}

const getHandoverOptions = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    const [tasks, recipients] = await Promise.all([
      Task.find({
        assignedTo: exit.employee,
        isDeleted: { $ne: true },
        status: { $ne: "Completed" }
      }).select("taskId title status dueDate department").sort({ dueDate: 1 }).lean(),
      ["Admin", "HR", "Manager"].includes(req.user.role)
        ? User.find({
            role: "Employee",
            department: exit.employeeSnapshot.department,
            isActive: true,
            isDeleted: { $ne: true },
            _id: { $ne: exit.employee }
          }).select("name employeeId department designation").sort({ name: 1 }).limit(100).lean()
        : Promise.resolve([])
    ])
    res.status(200).json({ success: true, tasks, recipients })
  } catch (error) {
    sendError(res, error, "Unable to load handover options")
  }
}

const createHandoverItem = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!exit.active) return res.status(409).json({ success: false, message: "Completed or cancelled offboarding cannot be changed" })
    if (!["Admin", "HR", "Manager"].includes(req.user.role) &&
        !isEmployeeSelf(req.user, exit)) {
      return res.status(403).json({ success: false, message: "You cannot add handover items" })
    }
    if (req.user.role === "Manager" && !isAuthorizedManager(req.user, exit)) {
      return res.status(403).json({ success: false, message: "You are not assigned to this employee" })
    }
    const title = String(req.body.title || "").trim()
    const description = String(req.body.description || "").trim()
    const dueDate = String(req.body.dueDate || "")
    if (!title || title.length > 160 || description.length > 3000 ||
        (dueDate && !isValidDate(dueDate))) {
      return res.status(400).json({ success: false, message: "Enter a valid handover title, description, and due date" })
    }
    let receivingEmployee
    if (req.body.receivingEmployee) {
      if (!mongoose.isValidObjectId(req.body.receivingEmployee)) {
        return res.status(400).json({ success: false, message: "Select a valid receiving employee" })
      }
      receivingEmployee = await User.findOne({
        _id: req.body.receivingEmployee,
        role: "Employee",
        department: exit.employeeSnapshot.department,
        isActive: true,
        isDeleted: { $ne: true }
      }).select("_id")
      if (!receivingEmployee) {
        return res.status(404).json({ success: false, message: "Active receiving employee in the same department not found" })
      }
    }
    const transfer = await KnowledgeTransfer.findOneAndUpdate(
      { offboarding: exit._id },
      {
        $setOnInsert: { offboarding: exit._id, employee: exit.employee },
        $push: {
          items: {
            title,
            description,
            knowledgeArea: String(req.body.knowledgeArea || "").trim().slice(0, 120),
            receivingEmployee: receivingEmployee?._id,
            dueDate: dueDate || undefined,
            status: "Pending",
            history: [{ actor: actorId(req), action: "Handover item created" }]
          }
        }
      },
      { upsert: true, returnDocument: "after", runValidators: true }
    )
    appendHistory(exit, req, "Handover item added", title)
    await exit.save()
    res.status(201).json({ success: true, transfer })
  } catch (error) {
    sendError(res, error, "Unable to add handover item")
  }
}

const updateHandoverItem = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!exit.active) return res.status(409).json({ success: false, message: "Completed or cancelled offboarding cannot be changed" })
    const transfer = await KnowledgeTransfer.findOne({ offboarding: exit._id })
    const item = transfer?.items.id(req.params.itemId)
    if (!item) return res.status(404).json({ success: false, message: "Handover item not found" })
    const employeeCanEdit = isEmployeeSelf(req.user, exit) &&
      ["Pending", "In Progress"].includes(item.status)
    const managerCanEdit = isAuthorizedManager(req.user, exit)
    if (!employeeCanEdit && !managerCanEdit && !["Admin", "HR"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "You cannot update this handover item" })
    }
    const status = req.body.status
    if (!["Pending", "In Progress", "Completed", "Accepted"].includes(status)) {
      return res.status(400).json({ success: false, message: "Choose a valid handover status" })
    }
    const completionNotes = String(req.body.completionNotes || "").trim()
    if (status === "Completed" && completionNotes.length < 8) {
      return res.status(400).json({ success: false, message: "Add completion notes before marking handover complete" })
    }
    if (status === "Accepted" && item.status !== "Completed") {
      return res.status(409).json({ success: false, message: "A handover item must be completed before it can be accepted" })
    }
    if (req.user.role === "Manager" && status !== "Accepted") {
      return res.status(403).json({ success: false, message: "Managers may accept completed handover items but cannot complete the employee's work" })
    }
    if (req.user.role === "Employee" && status === "Accepted") {
      return res.status(403).json({ success: false, message: "Employees cannot accept their own handover items" })
    }
    if (status === "Accepted" && !managerCanEdit && !["Admin", "HR"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Only the assigned manager may accept handover" })
    }
    const previousStatus = item.status
    item.status = status
    item.completionNotes = completionNotes
    item.history.push({
      actor: actorId(req),
      action: `Handover ${status.toLowerCase()}`,
      comments: completionNotes
    })
    if (status === "Accepted") transfer.managerAcceptedAt = new Date()
    if (isEmployeeSelf(req.user, exit) && status === "Completed") {
      transfer.employeeAcknowledgedAt = new Date()
    }
    await transfer.save()
    appendHistory(exit, req, `Handover ${previousStatus.toLowerCase()} to ${status.toLowerCase()}`)
    await exit.save()
    res.status(200).json({ success: true, transfer })
  } catch (error) {
    sendError(res, error, "Unable to update handover item")
  }
}

const reassignHandoverTask = async (req, res) => {
  let session
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!exit.active) return res.status(409).json({ success: false, message: "Completed or cancelled offboarding cannot be changed" })
    if (!["Admin", "HR"].includes(req.user.role) &&
        !isAuthorizedManager(req.user, exit)) {
      return res.status(403).json({ success: false, message: "Only the assigned manager or HR may approve a task reassignment" })
    }
    if (req.body.confirm !== true) {
      return res.status(400).json({ success: false, message: "Explicitly confirm this individual task reassignment" })
    }
    assertObjectId(req.body.taskId, "Select a valid task")
    assertObjectId(req.body.newAssigneeId, "Select a valid receiving employee")
    const [task, recipient] = await Promise.all([
      Task.findOne({ _id: req.body.taskId, assignedTo: exit.employee, isDeleted: { $ne: true } }),
      User.findOne({
        _id: req.body.newAssigneeId,
        role: "Employee",
        isActive: true,
        isDeleted: { $ne: true }
      }).select("_id employeeId department")
    ])
    if (!task) return res.status(404).json({ success: false, message: "Open task assigned to this employee not found" })
    if (task.status === "Completed") return res.status(409).json({ success: false, message: "Completed tasks cannot be reassigned" })
    if (!recipient) return res.status(404).json({ success: false, message: "Active receiving employee not found" })
    if (String(recipient._id) === String(exit.employee)) {
      return res.status(400).json({ success: false, message: "Choose a different receiving employee" })
    }
    if (recipient.department !== exit.employeeSnapshot.department) {
      return res.status(403).json({ success: false, message: "Tasks may only be assigned to an active employee in the same department" })
    }
    session = await mongoose.startSession()
    await session.withTransaction(async () => {
      const transfer = await KnowledgeTransfer.findOneAndUpdate(
        { offboarding: exit._id },
        {
          $setOnInsert: { offboarding: exit._id, employee: exit.employee },
          $push: {
            items: {
              title: `Task reassignment: ${task.title}`,
              description: "Approved individual task transfer",
              receivingEmployee: recipient._id,
              status: "Accepted",
              taskReassignments: [{
                task: task._id,
                previousAssignee: exit.employee,
                newAssignee: recipient._id,
                approvedBy: actorId(req)
              }],
              history: [{ actor: actorId(req), action: "Task reassignment approved" }]
            }
          }
        },
        { upsert: true, returnDocument: "after", runValidators: true, session }
      )
      const taskUpdate = await Task.updateOne(
        { _id: task._id, assignedTo: exit.employee },
        {
          $set: { assignedTo: recipient._id },
          $push: {
            handoverHistory: {
              offboarding: exit._id,
              previousAssignee: exit.employee,
              newAssignee: recipient._id,
              approvedBy: actorId(req)
            },
            activities: {
              performedBy: actorId(req),
              action: `Task reassigned during offboarding to ${recipient.employeeId}`
            }
          }
        },
        { session, runValidators: true }
      )
      if (!transfer || taskUpdate.matchedCount !== 1) {
        const error = new Error("Task assignment changed before reassignment could be recorded")
        error.status = 409
        throw error
      }
    })
    res.status(200).json({ success: true, message: "Task reassigned with an auditable handover record" })
  } catch (error) {
    sendError(res, error, "Unable to reassign task")
  } finally {
    if (session) await session.endSession()
  }
}

const updateConfirmedExitDate = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!["Admin", "HR"].includes(req.user.role) ||
        !["Notice Period", "Clearance In Progress", "Settlement Review", "Exit Ready"].includes(exit.status)) {
      return res.status(403).json({ success: false, message: "Only HR may confirm the last working date at this stage" })
    }
    const date = String(req.body.confirmedLastWorkingDate || "")
    const reason = String(req.body.reason || "").trim()
    if (!isValidDate(date) || date < exit.resignationDate) {
      return res.status(400).json({ success: false, message: "Enter a valid confirmed last working date" })
    }
    if (date !== exit.notice.proposedLastWorkingDate && reason.length < 20) {
      return res.status(400).json({ success: false, message: "A documented reason of at least 20 characters is required for a date override" })
    }
    const previousDate = exit.notice.confirmedLastWorkingDate
    exit.notice.confirmedLastWorkingDate = date
    exit.notice.overrideReason = date === exit.notice.proposedLastWorkingDate ? "" : reason
    appendHistory(exit, req, "HR updated confirmed last working date", `${previousDate || "Not set"} → ${date}. ${reason}`)
    await exit.save()
    res.status(200).json({ success: true, record: sanitizeOffboarding(exit, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to update confirmed last working date")
  }
}

const updateRehireEligibility = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!["Admin", "HR"].includes(req.user.role) || exit.status !== "Completed") {
      return res.status(403).json({ success: false, message: "Rehire decisions are available only to HR for completed exits" })
    }
    if (typeof req.body.eligibleForRehire !== "boolean") {
      return res.status(400).json({ success: false, message: "Specify rehire eligibility" })
    }
    const privateNotes = String(req.body.privateNotes || "").trim()
    if (privateNotes.length > 2000) return res.status(400).json({ success: false, message: "Private notes exceed 2000 characters" })
    exit.alumni = {
      eligibleForRehire: req.body.eligibleForRehire,
      rehireDecisionBy: actorId(req),
      rehireDecisionAt: new Date(),
      privateNotes
    }
    appendHistory(exit, req, "HR updated rehire eligibility")
    await exit.save()
    res.status(200).json({ success: true, message: "Alumni eligibility updated" })
  } catch (error) {
    sendError(res, error, "Unable to update alumni record")
  }
}

const getAlumni = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10))
    const filter = { status: "Completed", active: false }
    const search = String(req.query.search || "").trim().slice(0, 100)
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      filter.$or = [
        { "employeeSnapshot.name": { $regex: escaped, $options: "i" } },
        { "employeeSnapshot.employeeId": { $regex: escaped, $options: "i" } },
        { "employeeSnapshot.department": { $regex: escaped, $options: "i" } }
      ]
    }
    const [total, records] = await Promise.all([
      Offboarding.countDocuments(filter),
      Offboarding.find(filter)
        .select("employeeSnapshot exitType confirmedExitDate alumni.eligibleForRehire alumni.rehireDecisionAt createdAt")
        .sort({ confirmedExitDate: -1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
    ])
    res.status(200).json({
      success: true,
      records,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    })
  } catch (error) {
    sendError(res, error, "Unable to load alumni records")
  }
}

const deactivateEmployeeAccount = async (req, res) => {
  let session
  try {
    const exit = await loadExit(req.params.id)
    if (!assertAccess(req, res, exit)) return
    if (!["Admin", "HR"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Only Admin or HR may deactivate the exiting employee account" })
    }
    if (String(exit.employee) === String(req.user._id)) {
      return res.status(403).json({ success: false, message: "You cannot deactivate your own account" })
    }
    if (exit.status !== "Exit Ready" || !exit.notice.confirmedLastWorkingDate ||
        exit.notice.confirmedLastWorkingDate > getIndiaDate()) {
      return res.status(409).json({ success: false, message: "Account deactivation requires an approved exit and a reached last working date" })
    }
    if (req.body.confirmation !== true ||
        String(req.body.employeeId || "").trim().toUpperCase() !==
          String(exit.employeeSnapshot.employeeId || "").toUpperCase()) {
      return res.status(400).json({ success: false, message: "Confirm the action by entering the employee ID" })
    }
    const [clearance, settlement] = await Promise.all([
      ExitClearance.findOne({ offboarding: exit._id }).lean(),
      FinalSettlement.findOne({ offboarding: exit._id }).lean()
    ])
    const unresolvedClearances = (clearance?.items || []).filter((item) =>
      item.required && !["Cleared", "Not Applicable"].includes(item.status)
    )
    if (unresolvedClearances.length) {
      return res.status(409).json({ success: false, message: "Complete all required exit clearances before deactivation" })
    }
    if (settlement?.status !== "Completed") {
      return res.status(409).json({ success: false, message: "Record and complete the final settlement before deactivation" })
    }
    session = await mongoose.startSession()
    await session.withTransaction(async () => {
      const updated = await User.findOneAndUpdate(
        {
          _id: exit.employee,
          role: "Employee",
          isActive: true,
          isDeleted: { $ne: true }
        },
        {
          $set: {
            isActive: false,
            sessionId: null,
            activationToken: null,
            activationExpires: null,
            resetPasswordToken: null,
            resetPasswordExpires: null
          }
        },
        { returnDocument: "after", session }
      )
      if (!updated) {
        const error = new Error("Active employee account not found")
        error.status = 409
        throw error
      }
      appendHistory(exit, req, "HR deactivated employee account and completed offboarding", "", "Completed")
      exit.status = "Completed"
      exit.active = false
      exit.confirmedExitDate = exit.notice.confirmedLastWorkingDate
      exit.completedAt = new Date()
      exit.accountDeactivatedAt = new Date()
      exit.accountDeactivatedBy = actorId(req)
      await exit.save({ session })
    })
    res.status(200).json({ success: true, message: "Employee account deactivated and offboarding completed" })
  } catch (error) {
    sendError(res, error, "Unable to deactivate employee account")
  } finally {
    if (session) await session.endSession()
  }
}

module.exports = {
  createHandoverItem,
  createOffboarding,
  cancelDraft,
  deactivateEmployeeAccount,
  decideEarlyRelease,
  decideWithdrawal,
  getAlumni,
  getConfiguration,
  getDashboard,
  getHandoverOptions,
  getMyOffboarding,
  getNoticeProgress,
  getOffboarding,
  getOptions,
  getReports,
  hrReview,
  listOffboardings,
  managerReview,
  reassignHandoverTask,
  requestNoticeBuyout,
  requestEarlyRelease,
  requestWithdrawal,
  submitOffboarding,
  updateConfiguration,
  updateConfirmedExitDate,
  updateDraft,
  updateHandoverItem,
  decideNoticeBuyout,
  updateRehireEligibility
}
