const Department = require("../models/Department")
const crypto = require("node:crypto")
const mongoose = require("mongoose")
const User = require("../models/User")
const LearningCourse = require("../models/LearningCourse")
const LearningEnrollment = require("../models/LearningEnrollment")
const Onboarding = require("../models/Onboarding")
const OnboardingChecklist = require("../models/OnboardingChecklist")
const OnboardingMeeting = require("../models/OnboardingMeeting")
const OnboardingTemplate = require("../models/OnboardingTemplate")
const CompanyPolicy = require("../models/CompanyPolicy")
const EmployeeDocument = require("../models/EmployeeDocument")
const ProbationReview = require("../models/ProbationReview")
const PerformanceCheckIn = require("../models/PerformanceCheckIn")
const RecruitmentOffer = require("../models/RecruitmentOffer")
const Task = require("../models/Task")
const {
  canTransitionOnboarding,
  calculateOnboardingProgress,
  calculateProbationEndDate,
  ONBOARDING_STATUSES,
  validateChecklistStatus,
  validateJoiningProfile,
  validateOnboardingCompletion,
  sanitizeManagerRequirements
} = require("../utils/onboardingRules")
const {
  actorId,
  addActivity,
  addStatusHistory,
  canAccessOnboarding,
  getRequirementState,
  isHrOrAdmin,
  sanitizeAuditNote
} = require("../services/onboardingService")

function fail(res, status, message) {
  return res.status(status).json({ success: false, message })
}

function isValidId(value) {
  return typeof value === "string" && mongoose.Types.ObjectId.isValid(value)
}

function isManager(user) {
  return user?.role === "Manager"
}

function parsePage(query) {
  const page = Math.max(1, Math.min(100000, Number.parseInt(query.page, 10) || 1))
  const limit = Math.max(1, Math.min(100, Number.parseInt(query.limit, 10) || 20))
  return { page, limit }
}

function sanitizeProfile(profile = {}) {
  const address = (value) => ({
    line1: String(value?.line1 || "").trim().slice(0, 180),
    line2: String(value?.line2 || "").trim().slice(0, 180),
    city: String(value?.city || "").trim().slice(0, 100),
    state: String(value?.state || "").trim().slice(0, 100),
    country: String(value?.country || "").trim().slice(0, 100),
    postalCode: String(value?.postalCode || "").trim().slice(0, 20)
  })
  const contacts = Array.isArray(profile.emergencyContacts)
    ? profile.emergencyContacts.slice(0, 10).map((contact) => ({
      name: String(contact?.name || "").trim().slice(0, 100),
      relationship: String(contact?.relationship || "").trim().slice(0, 60),
      phone: String(contact?.phone || "").trim().slice(0, 25),
      alternatePhone: String(contact?.alternatePhone || "").trim().slice(0, 25)
    })).filter((contact) => Object.values(contact).some(Boolean))
    : []
  const education = Array.isArray(profile.education)
    ? profile.education.slice(0, 20).map((item) => ({
      qualification: String(item?.qualification || "").trim().slice(0, 120),
      institution: String(item?.institution || "").trim().slice(0, 180),
      university: String(item?.university || "").trim().slice(0, 180),
      specialization: String(item?.specialization || "").trim().slice(0, 120),
      passingYear: item?.passingYear ? Number(item.passingYear) : null,
      grade: String(item?.grade || "").trim().slice(0, 40)
    })).filter((item) => Object.values(item).some(Boolean))
    : []
  const previousEmployment = Array.isArray(profile.previousEmployment)
    ? profile.previousEmployment.slice(0, 20).map((item) => ({
      companyName: String(item?.companyName || "").trim().slice(0, 180),
      designation: String(item?.designation || "").trim().slice(0, 120),
      joiningDate: item?.joiningDate || null,
      leavingDate: item?.leavingDate || null,
      experienceYears: item?.experienceYears === "" ? 0 : Number(item?.experienceYears || 0),
      responsibilities: String(item?.responsibilities || "").trim().slice(0, 3000)
    })).filter((item) => Object.values(item).some(Boolean))
    : []

  return {
    personalEmail: String(profile.personalEmail || "").trim().toLowerCase().slice(0, 254),
    mobile: String(profile.mobile || "").trim().slice(0, 25),
    alternatePhone: String(profile.alternatePhone || "").trim().slice(0, 25),
    gender: String(profile.gender || ""),
    bloodGroup: String(profile.bloodGroup || ""),
    dateOfBirth: profile.dateOfBirth || null,
    currentAddress: address(profile.currentAddress),
    permanentAddress: address(profile.sameAsCurrentAddress ? profile.currentAddress : profile.permanentAddress),
    sameAsCurrentAddress: Boolean(profile.sameAsCurrentAddress),
    emergencyContacts: contacts,
    education,
    previousEmployment,
    noPreviousEmployment: Boolean(profile.noPreviousEmployment)
  }
}

function canViewSensitiveDocuments(user, onboarding) {
  return isHrOrAdmin(user) ||
    (user?.role === "Employee" && String(onboarding.employee) === String(actorId(user)))
}

function sanitizeForUser(onboarding, user, progress) {
  const result = onboarding.toObject ? onboarding.toObject() : { ...onboarding }
  result.progressPercentage = progress
  if (isManager(user)) {
    delete result.profile
    delete result.activity
    delete result.statusHistory
  }
  if (!isHrOrAdmin(user)) delete result.finalApproval
  delete result.templateSnapshot
  return result
}

async function getAccessibleOnboarding(req, id) {
  if (!isValidId(id)) return { error: ["Invalid onboarding ID", 400] }
  const onboarding = await Onboarding.findById(id)
  if (!onboarding) return { error: ["Onboarding record not found", 404] }
  const checklist = await OnboardingChecklist.findOne({ onboarding: onboarding._id })
  if (!await canAccessOnboarding(onboarding, req.user, checklist)) {
    return { error: ["Access denied", 403] }
  }
  return { onboarding, checklist }
}

async function getManagerOnboardingIds(user) {
  const [direct, assigned] = await Promise.all([
    Onboarding.find({
      $or: [
        { reportingManager: actorId(user) },
        { mentor: actorId(user) },
        { onboardingCoordinator: actorId(user) }
      ]
    }).distinct("_id"),
    OnboardingChecklist.find({ "tasks.assignedTo": actorId(user) }).distinct("onboarding")
  ])
  return [...new Set([...direct, ...assigned].map(String))]
}

async function validateAssignee(id, roles) {
  if (!id) return null
  if (!isValidId(String(id))) return undefined
  const user = await User.findOne({
    _id: id,
    role: { $in: roles },
    isActive: true,
    isDeleted: false
  }).select("_id role name department")
  return user || undefined
}

function snapshotChecklist(template, onboarding, actor) {
  const tasks = (template?.checklistTasks || []).map((item) => {
    const dueDate = new Date(onboarding.joiningDate)
    dueDate.setUTCDate(dueDate.getUTCDate() + Number(item.dueInDays || 0))
    let assignedTo = null
    if (item.assignedRole === "Employee") assignedTo = onboarding.employee
    if (item.assignedRole === "Manager") assignedTo = onboarding.reportingManager
    if (item.assignedRole === "HR") assignedTo = onboarding.hrRepresentative || actorId(actor)
    if (item.assignedRole === "Admin") assignedTo = actorId(actor)
    return {
      title: item.title,
      description: item.description,
      category: item.category,
      assignedRole: item.assignedRole,
      assignedTo,
      dueDate,
      priority: item.priority,
      mandatory: item.mandatory,
      history: [{ status: "Pending", changedBy: actorId(actor), note: "Created from onboarding template" }]
    }
  })
  return tasks
}

function getTaskId() {
  return `ONB-${crypto.randomBytes(6).toString("hex").toUpperCase()}`
}

exports.getOverview = async (req, res) => {
  try {
    if (!["Admin", "HR", "Manager"].includes(req.user.role)) return fail(res, 403, "Access denied")
    const filter = {}
    if (isManager(req.user)) {
      const managedIds = await getManagerOnboardingIds(req.user)
      filter._id = { $in: managedIds }
    }
    if (req.query.department) filter.department = String(req.query.department).slice(0, 100)
    if (req.query.status) {
      if (!ONBOARDING_STATUSES.includes(req.query.status)) {
        return fail(res, 400, "Invalid onboarding status")
      }
      filter.status = req.query.status
    }
    if (req.query.employeeId) {
      if (!isValidId(String(req.query.employeeId))) return fail(res, 400, "Invalid employee filter")
      filter.employee = req.query.employeeId
    }
    if (req.query.managerId && isHrOrAdmin(req.user)) {
      if (!isValidId(String(req.query.managerId))) return fail(res, 400, "Invalid manager filter")
      filter.reportingManager = req.query.managerId
    }
    if (req.query.from || req.query.to) {
      filter.joiningDate = {}
      if (req.query.from) {
        const from = new Date(req.query.from)
        if (!Number.isFinite(from.getTime())) return fail(res, 400, "Invalid start date filter")
        filter.joiningDate.$gte = from
      }
      if (req.query.to) {
        const to = new Date(req.query.to)
        if (!Number.isFinite(to.getTime())) return fail(res, 400, "Invalid end date filter")
        filter.joiningDate.$lte = to
      }
    }

    const records = await Onboarding.find(filter).select("employee status joiningDate department createdAt completedAt active").lean()
    const employeeIds = records.map((record) => record.employee)
    const [employees, checklists, documents, probations] = await Promise.all([
      User.find({ _id: { $in: employeeIds } }).select("name employeeId department").lean(),
      OnboardingChecklist.find({ onboarding: { $in: records.map((record) => record._id) } }).select("onboarding tasks.status tasks.dueDate tasks.mandatory").lean(),
      EmployeeDocument.find({ onboarding: { $in: records.map((record) => record._id) } }).select("onboarding status required").lean(),
      ProbationReview.find({ employee: { $in: employeeIds } }).select("status reviewDate expectedCompletionDate").lean()
    ])
    const employeeById = new Map(employees.map((employee) => [String(employee._id), employee]))
    const now = new Date()
    const todayStart = new Date(now)
    todayStart.setHours(0, 0, 0, 0)
    const todayEnd = new Date(todayStart)
    todayEnd.setDate(todayEnd.getDate() + 1)
    const weekEnd = new Date(todayStart)
    weekEnd.setDate(weekEnd.getDate() + 7)
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
    const monthly = new Map()
    const departments = new Map()
    const statusCounts = new Map()
    let completionTotalDays = 0
    let completedCount = 0

    for (const record of records) {
      const employee = employeeById.get(String(record.employee))
      const date = new Date(record.joiningDate)
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      monthly.set(month, (monthly.get(month) || 0) + 1)
      departments.set(record.department, (departments.get(record.department) || 0) + 1)
      statusCounts.set(record.status, (statusCounts.get(record.status) || 0) + 1)
      if (record.status === "Completed" && record.completedAt) {
        completionTotalDays += Math.max(0, (new Date(record.completedAt) - new Date(record.createdAt)) / 86400000)
        completedCount += 1
      }
    }

    const allTasks = checklists.flatMap((list) => list.tasks)
    const documentsPending = documents.filter((document) => document.status !== "Verified").length
    const docStatuses = new Map()
    for (const document of documents) docStatuses.set(document.status, (docStatuses.get(document.status) || 0) + 1)
    const probationStatuses = new Map()
    for (const probation of probations) probationStatuses.set(probation.status, (probationStatuses.get(probation.status) || 0) + 1)
    const monthRows = Array.from(monthly.entries()).sort(([a], [b]) => a.localeCompare(b)).slice(-12)
    const newJoiners = records.filter((record) => record.status !== "Cancelled")
    const overdueTasks = allTasks.filter((task) =>
      task.mandatory && !["Completed", "Not Applicable"].includes(task.status) &&
      task.dueDate && new Date(task.dueDate) < now
    ).length
    const activeJoiners = records.filter((record) => record.active && !["Completed", "Cancelled"].includes(record.status))

    res.json({
      success: true,
      metrics: {
        totalNewJoiners: newJoiners.length,
        joiningToday: newJoiners.filter((record) => new Date(record.joiningDate) >= todayStart && new Date(record.joiningDate) < todayEnd).length,
        joiningThisWeek: newJoiners.filter((record) => new Date(record.joiningDate) >= todayStart && new Date(record.joiningDate) < weekEnd).length,
        upcomingJoiners: newJoiners.filter((record) => new Date(record.joiningDate) >= todayEnd && record.status !== "Completed").length,
        onboardingInProgress: activeJoiners.length,
        completedOnboarding: records.filter((record) => record.status === "Completed").length,
        pendingDocuments: documentsPending,
        pendingVerification: documents.filter((document) => document.status === "Pending Verification").length,
        overdueTasks,
        employeesUnderProbation: probations.filter((item) => ["Under Probation", "Pending Review", "Extended"].includes(item.status)).length,
        upcomingProbationReviews: probations.filter((item) => item.reviewDate >= todayStart && item.reviewDate < weekEnd && !["Confirmed"].includes(item.status)).length,
        averageCompletionDays: completedCount ? Math.round((completionTotalDays / completedCount) * 10) / 10 : 0
      },
      charts: {
        monthlyJoiners: monthRows.map(([month, count]) => ({ month, count })),
        departmentJoiners: Array.from(departments, ([department, count]) => ({ department, count })).sort((a, b) => b.count - a.count),
        completionFunnel: Array.from(statusCounts, ([status, count]) => ({ status, count })),
        documentStatuses: Array.from(docStatuses, ([status, count]) => ({ status, count })),
        probationStatuses: Array.from(probationStatuses, ([status, count]) => ({ status, count }))
      },
      filters: {
        departments: [...new Set(records.map((record) => record.department))].sort(),
        employees: records.map((record) => ({
          id: record.employee,
          name: employeeById.get(String(record.employee))?.name || "Employee",
          employeeId: employeeById.get(String(record.employee))?.employeeId || ""
        }))
      },
      currentMonth: thisMonth
    })
  } catch (error) {
    console.error("Onboarding overview error:", error.name)
    return fail(res, 500, "Unable to load onboarding overview")
  }
}

exports.getOnboardings = async (req, res) => {
  try {
    const { page, limit } = parsePage(req.query)
    const filter = {}
    if (isManager(req.user)) filter._id = { $in: await getManagerOnboardingIds(req.user) }
    if (req.query.status) filter.status = req.query.status
    if (req.query.department) filter.department = String(req.query.department).slice(0, 100)
    if (req.query.employeeId) {
      if (!isValidId(String(req.query.employeeId))) return fail(res, 400, "Invalid employee filter")
      filter.employee = req.query.employeeId
    }
    if (req.query.from || req.query.to) {
      filter.joiningDate = {}
      if (req.query.from) filter.joiningDate.$gte = new Date(req.query.from)
      if (req.query.to) filter.joiningDate.$lte = new Date(req.query.to)
      if (Object.values(filter.joiningDate).some((value) => !Number.isFinite(value.getTime()))) {
        return fail(res, 400, "Invalid joining date filter")
      }
    }
    if (req.query.search) {
      const search = String(req.query.search).trim().slice(0, 100)
      const employees = await User.find({
        $or: [
          { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
          { employeeId: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }
        ]
      }).select("_id").limit(100).lean()
      filter.employee = { $in: employees.map((employee) => employee._id) }
    }
    const allowedSorts = ["joiningDate", "createdAt", "status"]
    const sortKey = allowedSorts.includes(req.query.sort) ? req.query.sort : "joiningDate"
    const sortDirection = req.query.order === "desc" ? -1 : 1
    const [records, total] = await Promise.all([
      Onboarding.find(filter)
        .populate("employee", "name employeeId department designation joiningDate")
        .populate("reportingManager", "name employeeId")
        .sort({ [sortKey]: sortDirection, _id: 1 })
        .skip((page - 1) * limit).limit(limit),
      Onboarding.countDocuments(filter)
    ])
    const rows = await Promise.all(records.map(async (record) => {
      const state = await getRequirementState(record)
      return sanitizeForUser(record, req.user, calculateOnboardingProgress(record, state))
    }))
    return res.json({
      success: true,
      onboardings: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    })
  } catch (error) {
    console.error("Onboarding list error:", error.name)
    return fail(res, 500, "Unable to load onboarding records")
  }
}

exports.createOnboarding = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can initiate onboarding")
  if (!isValidId(String(req.body.employeeId || ""))) return fail(res, 400, "Choose a valid employee")
  const session = await mongoose.startSession()
  try {
    let created
    await session.withTransaction(async () => {
      const employee = await User.findOne({
        _id: req.body.employeeId,
        role: "Employee",
        isDeleted: false
      }).select("name email employeeId phone department designation joiningDate employmentType isActive").session(session)
      if (!employee) throw Object.assign(new Error("Active employee record not found"), { status: 404 })

      const existing = await Onboarding.findOne({ employee: employee._id, active: true }).session(session)
      if (existing) throw Object.assign(new Error("An active onboarding already exists for this employee"), { status: 409 })

      if (req.body.recruitmentOfferId) {
        if (!isValidId(String(req.body.recruitmentOfferId))) {
          throw Object.assign(new Error("Invalid recruitment offer"), { status: 400 })
        }
        const offer = await RecruitmentOffer.findById(req.body.recruitmentOfferId)
          .populate({ path: "application", populate: { path: "candidate", select: "email" } })
          .session(session)
        if (!offer || offer.status !== "Converted" ||
            offer.application?.candidate?.email !== employee.email) {
          throw Object.assign(new Error("Onboarding can only be initiated for the matching converted candidate"), { status: 409 })
        }
      }

      const templateFilter = {
        active: true,
        department: { $in: [employee.department, ""] },
        designation: { $in: [employee.designation, ""] }
      }
      let template
      if (req.body.templateId) {
        if (!isValidId(String(req.body.templateId))) {
          throw Object.assign(new Error("Invalid onboarding template"), { status: 400 })
        }
        template = await OnboardingTemplate.findOne({ _id: req.body.templateId, active: true }).session(session)
        if (!template) throw Object.assign(new Error("Active onboarding template not found"), { status: 404 })
      } else {
        template = await OnboardingTemplate.findOne(templateFilter)
          .sort({ department: -1, designation: -1, updatedAt: -1 })
          .session(session)
      }
      if (!template) {
        throw Object.assign(new Error("Create and activate an onboarding template for this employee first"), { status: 409 })
      }
      if ((template.department && template.department !== employee.department) ||
          (template.designation && template.designation !== employee.designation)) {
        throw Object.assign(new Error("The selected template does not match the employee department and designation"), { status: 400 })
      }

      const reportingManager = await validateAssignee(req.body.reportingManager, ["Manager"])
      const departmentHead = await validateAssignee(req.body.departmentHead, ["Manager"])
      const mentor = await validateAssignee(req.body.mentor, ["Manager", "Employee"])
      const onboardingCoordinator = await validateAssignee(req.body.onboardingCoordinator, ["HR", "Admin"])
      const hrRepresentative = await validateAssignee(req.body.hrRepresentative, ["HR", "Admin"])
      if ([reportingManager, departmentHead, mentor, onboardingCoordinator, hrRepresentative].includes(undefined)) {
        throw Object.assign(new Error("One or more assigned users are invalid"), { status: 400 })
      }
      if (reportingManager && reportingManager.department !== employee.department) {
        throw Object.assign(new Error("Reporting manager must belong to the employee department"), { status: 400 })
      }
      if (departmentHead && departmentHead.department !== employee.department) {
        throw Object.assign(new Error("Department head must belong to the employee department"), { status: 400 })
      }

      const requiredPolicies = []
      for (const item of template?.policies || []) {
        const policy = await CompanyPolicy.findOne({ _id: item.policy, active: true }).session(session)
        if (!policy) {
          if (item.required) throw Object.assign(new Error("A required policy is unavailable"), { status: 409 })
          continue
        }
        requiredPolicies.push({
          policy: policy._id,
          version: policy.currentVersion,
          required: item.required
        })
      }
      const trainingCourses = []
      for (const item of template?.trainingCourses || []) {
        const course = await LearningCourse.findOne({ _id: item.course, status: "Published" }).session(session)
        if (!course) {
          if (item.mandatory) throw Object.assign(new Error("A required onboarding course is unavailable"), { status: 409 })
          continue
        }
        trainingCourses.push({
          course: course._id,
          mandatory: item.mandatory,
          dueInDays: item.dueInDays
        })
      }

      const joiningDate = employee.joiningDate || new Date()
      const templateSnapshot = {
        requiredDocuments: (template?.requiredDocuments || []).map((item) => ({
          category: item.category,
          required: item.required
        })),
        requiredPolicies,
        trainingCourses,
        checklistTasks: (template?.checklistTasks || []).map((item) => ({
          title: item.title,
          description: item.description,
          category: item.category,
          assignedRole: item.assignedRole,
          dueInDays: item.dueInDays,
          priority: item.priority,
          mandatory: item.mandatory
        })),
        collectBankDetails: Boolean(template?.collectBankDetails),
        probationDurationDays: template?.probationDurationDays || 90,
        officeLocation: template?.officeLocation || ""
      }
      const onboarding = new Onboarding({
        employee: employee._id,
        startedBy: actorId(req.user),
        recruitmentOffer: req.body.recruitmentOfferId || null,
        template: template._id,
        templateSnapshot,
        status: "Invited",
        joiningDate,
        department: employee.department,
        designation: employee.designation,
        reportingManager: reportingManager?._id || null,
        departmentHead: departmentHead?._id || null,
        mentor: mentor?._id || null,
        onboardingCoordinator: onboardingCoordinator?._id || null,
        hrRepresentative: hrRepresentative?._id || null,
        officeLocation: templateSnapshot.officeLocation,
        statusHistory: [{ status: "Invited", changedBy: actorId(req.user), note: "Onboarding explicitly initiated by HR" }],
        activity: [{ type: "Onboarding Started", actor: actorId(req.user), status: "Invited" }]
      })
      await onboarding.save({ session })
      await OnboardingChecklist.create([{
        onboarding: onboarding._id,
        employee: employee._id,
        tasks: snapshotChecklist(template, onboarding, req.user)
      }], { session })

      const probationStartDate = new Date(joiningDate)
      const durationDays = templateSnapshot.probationDurationDays
      const expectedCompletionDate = calculateProbationEndDate(probationStartDate, durationDays)
      const reviewDate = new Date(expectedCompletionDate)
      reviewDate.setUTCDate(reviewDate.getUTCDate() - 7)
      await ProbationReview.create([{
        employee: employee._id,
        onboarding: onboarding._id,
        joiningDate,
        probationStartDate,
        durationDays,
        expectedCompletionDate,
        reviewDate,
        reportingManager: reportingManager?._id || null,
        hrReviewer: hrRepresentative?._id || actorId(req.user),
        status: new Date() >= probationStartDate ? "Under Probation" : "Upcoming",
        history: [{ action: "Probation tracking started", actor: actorId(req.user), reviewDate }]
      }], { session })

      for (const courseItem of trainingCourses) {
        const dueDate = new Date(joiningDate)
        dueDate.setUTCDate(dueDate.getUTCDate() + Number(courseItem.dueInDays || 30))
        const existingEnrollment = await LearningEnrollment.findOne({
          employee: employee._id,
          course: courseItem.course
        }).session(session)
        if (!existingEnrollment) {
          await LearningEnrollment.create([{
            employee: employee._id,
            course: courseItem.course,
            assignedBy: actorId(req.user),
            status: "Assigned",
            dueDate,
            history: [{ status: "Assigned", changedBy: actorId(req.user), note: `Assigned through onboarding ${onboarding.onboardingNumber}` }]
          }], { session })
        }
      }
      created = onboarding
    })
    return res.status(201).json({
      success: true,
      message: "Onboarding initiated",
      onboarding: created
    })
  } catch (error) {
    if (error.status) return fail(res, error.status, error.message)
    if (error.code === 11000) return fail(res, 409, "An active onboarding or employee onboarding record already exists")
    console.error("Create onboarding error:", error.name)
    return fail(res, 500, "Unable to initiate onboarding")
  } finally {
    await session.endSession()
  }
}

exports.getMyOnboarding = async (req, res) => {
  try {
    const onboarding = await Onboarding.findOne({
      employee: actorId(req.user)
    }).sort({ createdAt: -1 })
      .populate("reportingManager", "name employeeId email phone designation")
      .populate("mentor", "name employeeId email phone designation")
      .populate("onboardingCoordinator", "name employeeId email phone designation")
      .populate("hrRepresentative", "name employeeId email phone designation")
      .populate("employee", "name employeeId email phone department designation joiningDate employmentType profilePhoto")
    if (!onboarding) return res.json({ success: true, onboarding: null })
    const [state, checklist] = await Promise.all([
      getRequirementState(onboarding),
      OnboardingChecklist.findOne({ onboarding: onboarding._id })
    ])
    return res.json({
      success: true,
      onboarding: sanitizeForUser(onboarding, req.user, calculateOnboardingProgress(onboarding, state)),
      requirements: state,
      checklist: (checklist?.tasks || []).filter((task) =>
        String(task.assignedTo) === String(actorId(req.user)) || task.assignedRole === "Employee"
      ),
      progressPercentage: calculateOnboardingProgress(onboarding, state)
    })
  } catch (error) {
    console.error("My onboarding error:", error.name)
    return fail(res, 500, "Unable to load your onboarding record")
  }
}

exports.getOnboarding = async (req, res) => {
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding, checklist } = result
    await onboarding.populate([
      { path: "employee", select: "name employeeId email department designation joiningDate employmentType profilePhoto" },
      { path: "reportingManager", select: "name employeeId designation" },
      { path: "departmentHead", select: "name employeeId designation" },
      { path: "mentor", select: "name employeeId designation" },
      { path: "onboardingCoordinator", select: "name employeeId email phone designation" },
      { path: "hrRepresentative", select: "name employeeId email phone designation" }
    ])
    const requirements = await getRequirementState(onboarding)
    const progressPercentage = calculateOnboardingProgress(onboarding, requirements)
    const visibleRequirements = isManager(req.user)
      ? sanitizeManagerRequirements(requirements, checklist?.tasks || [], actorId(req.user))
      : requirements
    return res.json({
      success: true,
      onboarding: sanitizeForUser(onboarding, req.user, progressPercentage),
      requirements: visibleRequirements,
      checklist: isHrOrAdmin(req.user)
        ? checklist?.tasks || []
        : req.user.role === "Employee"
          ? (checklist?.tasks || []).filter((task) =>
            String(task.assignedTo) === String(actorId(req.user)) || task.assignedRole === "Employee"
          )
          : (checklist?.tasks || []).filter((task) => String(task.assignedTo) === String(actorId(req.user)))
    })
  } catch (error) {
    console.error("Onboarding detail error:", error.name)
    return fail(res, 500, "Unable to load onboarding details")
  }
}

exports.saveProfile = async (req, res) => {
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding } = result
    if (req.user.role !== "Employee" || String(onboarding.employee) !== String(actorId(req.user))) {
      return fail(res, 403, "Only the employee can edit their joining form")
    }
    if (!["Invited", "In Progress", "Changes Requested"].includes(onboarding.status)) {
      return fail(res, 409, "Joining details can no longer be edited in the current workflow state")
    }
    const profile = sanitizeProfile(req.body.profile || {})
    if (profile.dateOfBirth && !Number.isFinite(new Date(profile.dateOfBirth).getTime())) {
      return fail(res, 400, "Enter a valid date of birth")
    }
    if (profile.previousEmployment.some((item) =>
      (item.joiningDate && !Number.isFinite(new Date(item.joiningDate).getTime())) ||
      (item.leavingDate && !Number.isFinite(new Date(item.leavingDate).getTime()))
    )) return fail(res, 400, "Enter valid previous employment dates")

    onboarding.profile = profile
    if (req.user.role === "Employee" && onboarding.status !== "In Progress") {
      addStatusHistory(onboarding, req.user, "In Progress", "Employee saved joining details")
    }
    addActivity(onboarding, req.user, "Profile draft saved", onboarding.status)
    await onboarding.save()
    return res.json({ success: true, message: "Joining details saved as draft", onboardingId: onboarding._id })
  } catch (error) {
    console.error("Save onboarding profile error:", error.name)
    return fail(res, 400, "Unable to save joining details")
  }
}

exports.submitProfile = async (req, res) => {
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding } = result
    if (req.user.role !== "Employee" || String(onboarding.employee) !== String(actorId(req.user))) {
      return fail(res, 403, "Only the employee can submit their joining form")
    }
    if (!["In Progress", "Changes Requested"].includes(onboarding.status)) {
      return fail(res, 409, "Joining details cannot be submitted in the current workflow state")
    }
    const validationError = validateJoiningProfile(onboarding.profile)
    if (validationError) return fail(res, 400, validationError)
    const employee = await User.findById(onboarding.employee).select("name email")
    if (!employee) return fail(res, 404, "Employee account not found")
    onboarding.profile.submittedAt = new Date()
    addStatusHistory(onboarding, req.user, "Submitted", "Employee submitted joining details")
    await onboarding.save()
    return res.json({ success: true, message: "Joining form submitted for verification" })
  } catch (error) {
    console.error("Submit onboarding profile error:", error.name)
    return fail(res, 400, "Unable to submit joining details")
  }
}

exports.changeStatus = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can manage onboarding approvals")
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding } = result
    const { status, note = "", confirm } = req.body
    if (!canTransitionOnboarding(onboarding.status, status)) {
      return fail(res, 409, `Cannot change onboarding from ${onboarding.status} to ${status}`)
    }
    if (["Changes Requested", "Cancelled"].includes(status) &&
        (typeof note !== "string" || note.trim().length < 8)) {
      return fail(res, 400, "Provide a clear reason for this workflow decision")
    }

    if (status === "Pending Final Approval" || status === "Completed") {
      const requirements = await getRequirementState(onboarding)
      const missing = validateOnboardingCompletion({
        profileSubmitted: Boolean(onboarding.profile.submittedAt),
        ...requirements,
        finalApproval: status === "Completed"
      })
      const blocking = status === "Pending Final Approval"
        ? missing.filter((item) => item !== "authorized HR final approval")
        : missing
      if (blocking.length) return fail(res, 409, `Onboarding is missing: ${blocking.join(", ")}`)
    }
    if ((status === "Completed" || status === "Cancelled") && confirm !== true) {
      return fail(res, 400, "Explicit confirmation is required for this final decision")
    }
    if (status === "Completed" && onboarding.finalApproval.approvedAt) {
      return fail(res, 409, "Final approval has already been recorded")
    }

    addStatusHistory(onboarding, req.user, status, note)
    if (status === "Completed") {
      onboarding.finalApproval = {
        approvedBy: actorId(req.user),
        approvedAt: new Date(),
        note: sanitizeAuditNote(note)
      }
      onboarding.completedAt = new Date()
      onboarding.active = false
      onboarding.activity.push({ type: "Onboarding Completed", actor: actorId(req.user), status })
    }
    if (status === "Cancelled") {
      onboarding.cancelledAt = new Date()
      onboarding.active = false
    }
    await onboarding.save()
    return res.json({ success: true, message: `Onboarding moved to ${status}`, status })
  } catch (error) {
    console.error("Onboarding status error:", error.name)
    return fail(res, 400, "Unable to update onboarding status")
  }
}

exports.updateAssignments = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can assign onboarding contacts")
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding } = result
    const assignments = [
      ["reportingManager", ["Manager"]],
      ["departmentHead", ["Manager"]],
      ["mentor", ["Manager", "Employee"]],
      ["onboardingCoordinator", ["HR", "Admin"]],
      ["hrRepresentative", ["HR", "Admin"]]
    ]
    for (const [field, roles] of assignments) {
      if (!Object.hasOwn(req.body, field)) continue
      if (!req.body[field]) {
        onboarding[field] = null
        continue
      }
      const assigned = await validateAssignee(req.body[field], roles)
      if (!assigned) return fail(res, 400, `Invalid ${field.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)}`)
      if (field === "reportingManager" && assigned.department !== onboarding.department) {
        return fail(res, 400, "Reporting manager must belong to the employee department")
      }
      onboarding[field] = assigned._id
    }
    addActivity(onboarding, req.user, "Onboarding contacts assigned")
    await onboarding.save()
    const checklist = await OnboardingChecklist.findOne({ onboarding: onboarding._id })
    if (checklist) {
      for (const task of checklist.tasks) {
        if (task.assignedRole === "Manager") task.assignedTo = onboarding.reportingManager || null
        if (task.assignedRole === "HR") task.assignedTo = onboarding.hrRepresentative || onboarding.onboardingCoordinator || null
      }
      await checklist.save()
    }
    await ProbationReview.updateOne(
      { onboarding: onboarding._id },
      { $set: { reportingManager: onboarding.reportingManager || null, hrReviewer: onboarding.hrRepresentative || onboarding.onboardingCoordinator || null } }
    )
    return res.json({ success: true, message: "Onboarding contacts updated" })
  } catch (error) {
    console.error("Onboarding assignments error:", error.name)
    return fail(res, 400, "Unable to update onboarding contacts")
  }
}

exports.getOptions = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Access denied")
  try {
    const [employees, managers, hrUsers, departments, templates] = await Promise.all([
      User.find({ role: "Employee", isDeleted: false }).select("name employeeId department designation joiningDate").sort({ name: 1 }).limit(500),
      User.find({ role: "Manager", isActive: true, isDeleted: false }).select("name employeeId department designation").sort({ name: 1 }).limit(500),
      User.find({ role: { $in: ["Admin", "HR"] }, isActive: true, isDeleted: false }).select("name employeeId role").sort({ name: 1 }).limit(500),
      Department.find().select("name").sort({ name: 1 }),
      OnboardingTemplate.find({ active: true }).select("name department designation").sort({ name: 1 })
    ])
    return res.json({ success: true, employees, managers, hrUsers, departments, templates })
  } catch (error) {
    console.error("Onboarding options error:", error.name)
    return fail(res, 500, "Unable to load onboarding options")
  }
}

exports.updateChecklistTask = async (req, res) => {
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding, checklist } = result
    if (!checklist) return fail(res, 404, "Onboarding checklist not found")
    const task = checklist.tasks.id(req.params.taskId)
    if (!task) return fail(res, 404, "Checklist task not found")
    const roleCanUpdate = isHrOrAdmin(req.user) ||
      (req.user.role === "Employee" && String(onboarding.employee) === String(actorId(req.user)) &&
        (String(task.assignedTo) === String(actorId(req.user)) || task.assignedRole === "Employee")) ||
      (isManager(req.user) && (String(task.assignedTo) === String(actorId(req.user)) ||
        ["Manager", "Department Head"].includes(task.assignedRole)))
    if (!roleCanUpdate) return fail(res, 403, "You cannot update this checklist task")
    if (req.body.status) {
      const validationError = validateChecklistStatus({
        status: req.body.status,
        isMandatory: task.mandatory,
        actorRole: req.user.role,
        reason: req.body.reason || ""
      })
      if (validationError) return fail(res, 400, validationError)
      task.status = req.body.status
      task.completedAt = req.body.status === "Completed" ? new Date() : null
      task.completionReason = req.body.status === "Not Applicable" ? sanitizeAuditNote(req.body.reason) : ""
      task.history.push({
        status: req.body.status,
        changedBy: actorId(req.user),
        note: sanitizeAuditNote(req.body.reason || req.body.comments)
      })
      addActivity(onboarding, req.user, "Checklist task updated", req.body.status)
      await onboarding.save()
    }
    if (req.body.comments !== undefined) {
      if (typeof req.body.comments !== "string" || req.body.comments.length > 2000) {
        return fail(res, 400, "Comments must be 2000 characters or fewer")
      }
      task.comments = req.body.comments.trim()
    }
    await checklist.save()
    return res.json({ success: true, task })
  } catch (error) {
    console.error("Onboarding checklist update error:", error.name)
    return fail(res, 400, "Unable to update checklist task")
  }
}

exports.createTaskFromChecklist = async (req, res) => {
  const session = await mongoose.startSession()
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding, checklist } = result
    if (!checklist) return fail(res, 404, "Onboarding checklist not found")
    const checklistTask = checklist.tasks.id(req.params.taskId)
    if (!checklistTask) return fail(res, 404, "Checklist task not found")
    if (!["Admin", "HR", "Manager"].includes(req.user.role)) return fail(res, 403, "Access denied")
    if (checklistTask.linkedTask) {
      return res.json({ success: true, taskId: checklistTask.linkedTask, alreadyLinked: true })
    }
    if (!checklistTask.assignedTo ||
        !["Manager", "Employee"].includes(checklistTask.assignedRole)) {
      return fail(res, 400, "Only tasks assigned to an employee or manager can be linked")
    }
    if (isManager(req.user) && String(checklistTask.assignedTo) !== String(actorId(req.user))) {
      return fail(res, 403, "You cannot create tasks for this onboarding")
    }
    let linkedTaskId
    await session.withTransaction(async () => {
      const existing = await Task.findOne({ onboardingChecklist: checklistTask._id }).session(session)
      if (existing) {
        checklistTask.linkedTask = existing._id
        linkedTaskId = existing._id
        await checklist.save({ session })
        return
      }
      const dueDate = checklistTask.dueDate || new Date(Date.now() + 7 * 86400000)
      const [created] = await Task.create([{
        taskId: getTaskId(),
        title: checklistTask.title,
        description: checklistTask.description,
        assignedTo: checklistTask.assignedTo,
        assignedBy: actorId(req.user),
        department: onboarding.department,
        priority: checklistTask.priority,
        status: "To Do",
        progress: 0,
        startDate: new Date(),
        dueDate,
        onboardingChecklist: checklistTask._id,
        activities: [{ performedBy: actorId(req.user), action: `Created from onboarding ${onboarding.onboardingNumber}` }]
      }], { session })
      checklistTask.linkedTask = created._id
      await checklist.save({ session })
      linkedTaskId = created._id
    })
    if (!checklistTask.linkedTask) {
      checklistTask.linkedTask = linkedTaskId
      await checklist.save()
    }
    return res.status(201).json({ success: true, taskId: linkedTaskId })
  } catch (error) {
    if (error.code === 11000) {
      const existing = await Task.findOne({ onboardingChecklist: req.params.taskId }).select("_id")
      if (existing) return res.json({ success: true, taskId: existing._id, alreadyLinked: true })
    }
    console.error("Onboarding task integration error:", error.name)
    return fail(res, 500, "Unable to create the linked task")
  } finally {
    await session.endSession()
  }
}

exports.getTimeline = async (req, res) => {
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    let events = result.onboarding.activity || []
    if (isManager(req.user)) {
      events = events.filter((event) => !/document|bank|profile/i.test(event.type))
    }
    return res.json({ success: true, events: events.slice(-250).reverse() })
  } catch (error) {
    console.error("Onboarding timeline error:", error.name)
    return fail(res, 500, "Unable to load onboarding activity")
  }
}

exports.getReports = async (req, res) => {
  if (!["Admin", "HR", "Manager"].includes(req.user.role)) return fail(res, 403, "Access denied")
  try {
    const filter = {}
    if (isManager(req.user)) filter._id = { $in: await getManagerOnboardingIds(req.user) }
    if (req.query.department) filter.department = String(req.query.department).slice(0, 100)
    const records = await Onboarding.find(filter)
      .populate("employee", "name employeeId department designation joiningDate")
      .sort({ joiningDate: -1 })
      .limit(1000)
    const report = []
    for (const record of records) {
      const requirements = await getRequirementState(record)
      const progressPercentage = calculateOnboardingProgress(record, requirements)
      const reportItem = {
        onboardingNumber: record.onboardingNumber,
        employeeId: record.employee?.employeeId || "",
        employee: record.employee?.name || "",
        department: record.department,
        designation: record.designation,
        joiningDate: record.joiningDate,
        status: record.status,
        progressPercentage,
        pendingTraining: requirements.training.filter((item) => item.mandatory && !item.completed).length
      }
      if (isHrOrAdmin(req.user)) {
        reportItem.pendingDocuments = requirements.documents.filter((item) => item.required && !item.verified).length
      }
      report.push(reportItem)
    }
    return res.json({ success: true, reports: report })
  } catch (error) {
    console.error("Onboarding reports error:", error.name)
    return fail(res, 500, "Unable to generate onboarding report")
  }
}

exports.getMeetings = async (req, res) => {
  try {
    const filter = {}
    if (req.user.role === "Employee") filter.employee = actorId(req.user)
    else if (isManager(req.user)) filter.manager = actorId(req.user)
    else if (!isHrOrAdmin(req.user)) return fail(res, 403, "Access denied")
    if (req.query.from || req.query.to) {
      filter.startsAt = {}
      if (req.query.from) filter.startsAt.$gte = new Date(req.query.from)
      if (req.query.to) filter.startsAt.$lte = new Date(req.query.to)
      if (Object.values(filter.startsAt).some((date) => !Number.isFinite(date.getTime()))) {
        return fail(res, 400, "Invalid meeting date filter")
      }
    }
    const meetings = await OnboardingMeeting.find(filter)
      .populate("employee", "name employeeId department designation")
      .populate("manager", "name employeeId designation")
      .populate("onboarding", "onboardingNumber status joiningDate")
      .sort({ startsAt: 1 }).limit(500)
    return res.json({ success: true, meetings })
  } catch (error) {
    console.error("Onboarding meetings list error:", error.name)
    return fail(res, 500, "Unable to load introduction meetings")
  }
}

async function meetingConflict(employeeId, managerId, startsAt, durationMinutes, excludingId) {
  const end = new Date(startsAt.getTime() + durationMinutes * 60000)
  const filter = {
    status: "Scheduled",
    startsAt: { $lt: end },
    $or: [{ employee: employeeId }, { manager: managerId }]
  }
  if (excludingId) filter._id = { $ne: excludingId }
  const [meetings, checkIns] = await Promise.all([
    OnboardingMeeting.find(filter).select("startsAt durationMinutes").lean(),
    PerformanceCheckIn.find({
      status: "Scheduled",
      scheduledAt: { $lt: end },
      $or: [{ employee: employeeId }, { manager: managerId }]
    }).select("scheduledAt durationMinutes").lean()
  ])
  return [...meetings.map((item) => ({
    startsAt: item.startsAt,
    durationMinutes: item.durationMinutes
  })), ...checkIns.map((item) => ({
    startsAt: item.scheduledAt,
    durationMinutes: item.durationMinutes
  }))].some((item) =>
    new Date(item.startsAt).getTime() + item.durationMinutes * 60000 > startsAt.getTime()
  )
}

exports.createMeeting = async (req, res) => {
  if (!["Admin", "HR", "Manager"].includes(req.user.role)) return fail(res, 403, "Access denied")
  try {
    if (!isValidId(String(req.body.onboardingId || ""))) return fail(res, 400, "Choose a valid onboarding record")
    const onboarding = await Onboarding.findById(req.body.onboardingId)
    if (!onboarding || !onboarding.active) return fail(res, 404, "Active onboarding record not found")
    const isAssignedManager = req.user.role === "Manager" &&
      String(onboarding.reportingManager) === String(actorId(req.user))
    if (!isHrOrAdmin(req.user) && !isAssignedManager) {
      return fail(res, 403, "Only the assigned manager or HR can schedule this meeting")
    }
    const managerId = isAssignedManager ? actorId(req.user) : onboarding.reportingManager
    if (!managerId) return fail(res, 409, "Assign a reporting manager before scheduling an introduction")
    const startsAt = new Date(req.body.startsAt)
    const durationMinutes = Number(req.body.durationMinutes || 30)
    if (!Number.isFinite(startsAt.getTime()) || startsAt <= new Date() ||
        !Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 180) {
      return fail(res, 400, "Choose a valid future meeting time and a duration between 15 and 180 minutes")
    }
    const topic = String(req.body.topic || "").trim()
    if (!topic || topic.length > 160) return fail(res, 400, "Enter a meeting topic")
    const meetingLink = String(req.body.meetingLink || "").trim()
    if (meetingLink && !/^https:\/\/[^\s]+$/i.test(meetingLink)) {
      return fail(res, 400, "Meeting links must use HTTPS")
    }
    if (await meetingConflict(onboarding.employee, managerId, startsAt, durationMinutes)) {
      return fail(res, 409, "The employee or manager already has a meeting at that time")
    }
    const meeting = await OnboardingMeeting.create({
      onboarding: onboarding._id,
      employee: onboarding.employee,
      manager: managerId,
      topic,
      startsAt,
      durationMinutes,
      location: String(req.body.location || "").trim().slice(0, 180),
      meetingLink,
      notes: String(req.body.notes || "").trim().slice(0, 2000),
      createdBy: actorId(req.user),
      history: [{ action: "Introduction meeting scheduled", actor: actorId(req.user) }]
    })
    addActivity(onboarding, req.user, "Manager Introduction Meeting Scheduled", "Scheduled")
    await onboarding.save()
    return res.status(201).json({ success: true, meeting })
  } catch (error) {
    console.error("Onboarding meeting schedule error:", error.name)
    return fail(res, 400, "Unable to schedule introduction meeting")
  }
}

exports.updateMeeting = async (req, res) => {
  try {
    if (!isValidId(req.params.meetingId)) return fail(res, 400, "Invalid meeting ID")
    const meeting = await OnboardingMeeting.findById(req.params.meetingId)
    if (!meeting) return fail(res, 404, "Meeting not found")
    const authorized = isHrOrAdmin(req.user) ||
      (req.user.role === "Manager" && String(meeting.manager) === String(actorId(req.user)))
    if (!authorized) return fail(res, 403, "Only the assigned manager or HR can update this meeting")
    if (meeting.status !== "Scheduled") return fail(res, 409, "Only scheduled meetings can be updated")
    if (req.body.status) {
      if (!["Completed", "Cancelled"].includes(req.body.status)) return fail(res, 400, "Invalid meeting status")
      if (req.body.status === "Cancelled" && String(req.body.note || "").trim().length < 8) {
        return fail(res, 400, "Provide a reason for cancelling the meeting")
      }
      meeting.status = req.body.status
    }
    if (req.body.startsAt || req.body.durationMinutes !== undefined) {
      const startsAt = req.body.startsAt ? new Date(req.body.startsAt) : meeting.startsAt
      const durationMinutes = Number(req.body.durationMinutes ?? meeting.durationMinutes)
      if (!Number.isFinite(startsAt.getTime()) || startsAt <= new Date() ||
          !Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 180) {
        return fail(res, 400, "Choose a valid future meeting time and duration")
      }
      if (await meetingConflict(meeting.employee, meeting.manager, startsAt, durationMinutes, meeting._id)) {
        return fail(res, 409, "The employee or manager already has a meeting at that time")
      }
      meeting.startsAt = startsAt
      meeting.durationMinutes = durationMinutes
    }
    if (req.body.location !== undefined) meeting.location = String(req.body.location).trim().slice(0, 180)
    if (req.body.meetingLink !== undefined) {
      const link = String(req.body.meetingLink).trim()
      if (link && !/^https:\/\/[^\s]+$/i.test(link)) return fail(res, 400, "Meeting links must use HTTPS")
      meeting.meetingLink = link
    }
    if (req.body.notes !== undefined) meeting.notes = String(req.body.notes).trim().slice(0, 2000)
    meeting.history.push({ action: req.body.status || "Meeting rescheduled or updated", actor: actorId(req.user) })
    await meeting.save()
    return res.json({ success: true, meeting })
  } catch (error) {
    console.error("Onboarding meeting update error:", error.name)
    return fail(res, 400, "Unable to update introduction meeting")
  }
}

exports.addInitialGoal = async (req, res) => {
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding } = result
    if (!isHrOrAdmin(req.user) &&
        !(isManager(req.user) && String(onboarding.reportingManager) === String(actorId(req.user)))) {
      return fail(res, 403, "Only the assigned manager or HR can set initial goals")
    }
    const title = String(req.body.title || "").trim()
    const description = String(req.body.description || "").trim()
    const dueDate = new Date(req.body.dueDate)
    if (!title || title.length > 160 || description.length > 1000 ||
        !Number.isFinite(dueDate.getTime()) || onboarding.initialGoals.length >= 20) {
      return fail(res, 400, "Enter a valid goal, due date, and description")
    }
    if (onboarding.initialGoals.some((goal) =>
      goal.status !== "Completed" && goal.title.toLowerCase() === title.toLowerCase()
    )) return fail(res, 409, "An active onboarding goal with this title already exists")
    onboarding.initialGoals.push({
      title,
      description,
      dueDate,
      createdBy: actorId(req.user)
    })
    addActivity(onboarding, req.user, "Initial Goal Assigned")
    await onboarding.save()
    return res.status(201).json({ success: true, goal: onboarding.initialGoals.at(-1) })
  } catch (error) {
    console.error("Onboarding initial goal error:", error.name)
    return fail(res, 400, "Unable to add onboarding goal")
  }
}

exports.updateInitialGoal = async (req, res) => {
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding } = result
    const goal = onboarding.initialGoals.id(req.params.goalId)
    if (!goal) return fail(res, 404, "Onboarding goal not found")
    const isAssignedManager = isManager(req.user) &&
      String(onboarding.reportingManager) === String(actorId(req.user))
    const isEmployee = req.user.role === "Employee" &&
      String(onboarding.employee) === String(actorId(req.user))
    if (!isHrOrAdmin(req.user) && !isAssignedManager && !isEmployee) {
      return fail(res, 403, "Access denied")
    }
    if (req.body.status !== undefined) {
      if (!["Pending", "In Progress", "Completed"].includes(req.body.status)) {
        return fail(res, 400, "Choose a valid goal status")
      }
      if (req.body.status === "Completed" && !isAssignedManager && !isHrOrAdmin(req.user)) {
        return fail(res, 403, "Only the assigned manager or HR can complete an onboarding goal")
      }
      goal.status = req.body.status
      goal.completedAt = req.body.status === "Completed" ? new Date() : null
    }
    addActivity(onboarding, req.user, "Initial Goal Updated", goal.status)
    await onboarding.save()
    return res.json({ success: true, goal })
  } catch (error) {
    console.error("Update onboarding goal error:", error.name)
    return fail(res, 400, "Unable to update onboarding goal")
  }
}

exports.submitManagerFeedback = async (req, res) => {
  try {
    const result = await getAccessibleOnboarding(req, req.params.id)
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding } = result
    if (!isHrOrAdmin(req.user) &&
        !(isManager(req.user) && String(onboarding.reportingManager) === String(actorId(req.user)))) {
      return fail(res, 403, "Only the assigned manager or HR can submit onboarding feedback")
    }
    const feedback = String(req.body.feedback || "").trim()
    if (feedback.length < 10 || feedback.length > 3000) {
      return fail(res, 400, "Feedback must contain 10 to 3000 characters")
    }
    onboarding.managerFeedback.push({ manager: actorId(req.user), feedback })
    addActivity(onboarding, req.user, "Manager Onboarding Feedback Submitted")
    await onboarding.save()
    return res.status(201).json({ success: true, message: "Onboarding feedback saved" })
  } catch (error) {
    console.error("Onboarding manager feedback error:", error.name)
    return fail(res, 400, "Unable to save onboarding feedback")
  }
}
