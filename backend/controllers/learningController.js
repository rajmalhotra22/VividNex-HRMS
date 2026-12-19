const crypto = require("node:crypto")
const path = require("node:path")
const mongoose = require("mongoose")
const Counter = require("../models/Counter")
const Department = require("../models/Department")
const LearningAssignmentSubmission = require("../models/LearningAssignmentSubmission")
const LearningCertificate = require("../models/LearningCertificate")
const LearningCourse = require("../models/LearningCourse")
const LearningEnrollment = require("../models/LearningEnrollment")
const LearningFeedback = require("../models/LearningFeedback")
const LearningPath = require("../models/LearningPath")
const LearningPathAssignment = require("../models/LearningPathAssignment")
const LearningProfile = require("../models/LearningProfile")
const LearningQuizAttempt = require("../models/LearningQuizAttempt")
const LearningSession = require("../models/LearningSession")
const PerformanceCompetency = require("../models/PerformanceCompetency")
const PerformanceSkill = require("../models/PerformanceSkill")
const User = require("../models/User")
const {
  actorId,
  canAccessTarget,
  findEmployee,
  getVisibleEmployeeIds
} = require("../services/performanceAccess")
const {
  areCourseRequirementsComplete,
  calculateCourseProgress,
  canAccessCourse,
  canEnroll,
  certificateEligible,
  flattenLessons,
  gradeQuiz,
  isAttemptExpired,
  validateCourseFeedback,
  validateCourseInput
} = require("../utils/learningRules")
const {
  getLearningFilePath,
  removeLearningFile,
  saveLearningFile
} = require("../services/learningStorage")

const employeeFields = "name employeeId department designation profilePhoto role"
const questionAnswerSelect =
  "+modules.chapters.lessons.quiz.questions.correctText +modules.chapters.lessons.quiz.questions.explanation"

function isValidId(value) {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value)
}

async function courseVisibleToUser(user, course) {
  if (canAccessCourse(user, course)) return true
  if (user?.role !== "Manager") return false
  const ids = await getScopeIds(user)
  return course.assignedEmployees?.some((id) =>
    ids.some((employeeId) => String(employeeId) === String(id))
  )
}

function isAdminHr(user) {
  return ["Admin", "HR"].includes(user?.role)
}

function safeCourse(course, revealAnswers = false) {
  const result = course?.toObject ? course.toObject() : course
  if (!result) return null
  if (!revealAnswers) {
    delete result.assignedEmployees
    delete result.history
    delete result.createdBy
    delete result.updatedBy
    for (const lesson of flattenLessons(result)) {
      for (const question of lesson.quiz?.questions || []) {
        delete question.correctOptions
        delete question.correctText
        delete question.explanation
      }
    }
  }
  return result
}

function safeAttempt(attempt, includeResult = false) {
  const result = attempt.toObject()
  delete result.questionSnapshot
  if (!includeResult) {
    delete result.score
    delete result.totalMarks
    delete result.percentage
    delete result.passed
  }
  return result
}

function sendError(res, error) {
  if (error?.status === 400) {
    return res.status(400).json({ success: false, message: error.message })
  }
  if (error?.code === 11000) {
    return res.status(409).json({ success: false, message: "This learning record already exists" })
  }
  if (error?.name === "ValidationError" || error?.name === "CastError") {
    return res.status(400).json({ success: false, message: "Check the submitted learning data" })
  }
  console.error("Learning API error:", error?.name || "Error")
  return res.status(500).json({ success: false, message: "Unable to complete the learning request" })
}

function pagination(query) {
  const page = Math.max(1, Math.min(100000, Number.parseInt(query.page, 10) || 1))
  const limit = Math.max(1, Math.min(100, Number.parseInt(query.limit, 10) || 20))
  return { page, limit, skip: (page - 1) * limit }
}

function escapedSearch(value) {
  return String(value || "").trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

async function loadCourse(courseId, withAnswers = false) {
  if (!isValidId(String(courseId || ""))) return null
  let query = LearningCourse.findById(courseId)
  if (withAnswers) query = query.select(questionAnswerSelect)
  return query
}

async function getScopeIds(user) {
  const ids = await getVisibleEmployeeIds(user)
  if (user.role === "Manager" && !ids.some((id) => String(id) === String(actorId(user)))) {
    ids.push(actorId(user))
  }
  return ids
}

async function getAuthorizedEmployee(req, employeeId) {
  const employee = await findEmployee(employeeId)
  if (!employee) return null
  if (String(employee._id) === String(actorId(req.user))) return employee
  if (!(await canAccessTarget(req.user, employee))) return null
  return employee
}

async function getEnrollmentForUser(req, enrollmentId, { withAnswers = false } = {}) {
  if (!isValidId(String(enrollmentId || ""))) return { error: "Invalid enrollment ID", status: 400 }
  const enrollment = await LearningEnrollment.findById(enrollmentId)
  if (!enrollment) return { error: "Enrollment not found", status: 404 }
  if (String(enrollment.employee) !== String(actorId(req.user))) {
    const employee = await findEmployee(enrollment.employee)
    if (!isAdminHr(req.user) && !(await canAccessTarget(req.user, employee))) {
      return { error: "Access denied", status: 403 }
    }
  }
  const course = await loadCourse(enrollment.course, withAnswers)
  if (!course) return { error: "Course not found", status: 404 }
  return { enrollment, course }
}

async function getCompletedCourseIds(employeeId) {
  return LearningEnrollment.find({
    employee: employeeId,
    status: "Completed"
  }).distinct("course")
}

async function createCertificate(enrollment, course, employee, issuedBy = null, attempts = [], submissions = []) {
  if (!certificateEligible(course, enrollment, attempts, submissions)) return null
  const existing = await LearningCertificate.findOne({ enrollment: enrollment._id })
  if (existing) return existing
  const counter = await Counter.findByIdAndUpdate(
    "learning_certificate",
    { $inc: { sequence: 1 } },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
  )
  const certificateId = `VN-LRN-CERT-${String(counter.sequence).padStart(6, "0")}`
  const validityDays = Number(course.certificateValidityDays || 0)
  const expiresAt = validityDays > 0
    ? new Date(enrollment.completedAt.getTime() + validityDays * 86400000)
    : null
  return LearningCertificate.create({
    certificateId,
    verificationToken: crypto.randomBytes(32).toString("hex"),
    enrollment: enrollment._id,
    employee: employee._id,
    course: course._id,
    employeeName: employee.name,
    courseTitle: course.title,
    instructorName: course.instructorName,
    durationMinutes: course.durationMinutes,
    completedAt: enrollment.completedAt || new Date(),
    expiresAt,
    issuedBy,
    history: [{ action: "Issued", changedBy: issuedBy }]
  })
}

async function refreshEnrollmentProgress(enrollment, course, changedBy) {
  const lessonIds = (enrollment.lessonProgress || [])
    .filter((progress) => progress.completedAt)
    .map((progress) => progress.lesson)
  const [attempts, submissions] = await Promise.all([
    LearningQuizAttempt.find({ enrollment: enrollment._id, status: "Graded" }).select("lesson passed").lean(),
    LearningAssignmentSubmission.find({ enrollment: enrollment._id }).select("lesson status marks").lean()
  ])
  enrollment.progressPercentage = calculateCourseProgress(course, lessonIds)
  const wasComplete = enrollment.status === "Completed"
  const isComplete = areCourseRequirementsComplete(course, enrollment, attempts, submissions)
  enrollment.status = isComplete
    ? "Completed"
    : enrollment.dueDate && enrollment.dueDate < new Date()
      ? "Overdue"
      : lessonIds.length ? "In Progress" : "Enrolled"
  if (isComplete && !enrollment.completedAt) enrollment.completedAt = new Date()
  if (!isComplete) enrollment.completedAt = null
  enrollment.lastActivityAt = new Date()
  if (wasComplete !== isComplete) {
    enrollment.history.push({
      status: enrollment.status,
      changedBy,
      note: isComplete ? "Course requirements satisfied" : "Course completion was recalculated"
    })
  }
  await enrollment.save()
  if (isComplete) {
    const employee = await User.findById(enrollment.employee).select(employeeFields)
    if (employee && course.certificateAvailable) {
      await createCertificate(enrollment, course, employee, changedBy, attempts, submissions)
    }
  }
  return enrollment
}

async function loadLesson(course, lessonId) {
  if (!isValidId(String(lessonId || ""))) return null
  return flattenLessons(course).find((lesson) => String(lesson._id) === String(lessonId)) || null
}

function lessonProgress(enrollment, lessonId) {
  let progress = enrollment.lessonProgress.find((item) => String(item.lesson) === String(lessonId))
  if (!progress) {
    enrollment.lessonProgress.push({ lesson: lessonId })
    progress = enrollment.lessonProgress[enrollment.lessonProgress.length - 1]
  }
  return progress
}

async function validateDepartmentNames(names) {
  if (!Array.isArray(names)) return false
  if (!names.length) return true
  const existing = await Department.find({ name: { $in: names } }).distinct("name")
  return existing.length === new Set(names).size
}

async function validateEmployeeIds(ids) {
  if (!Array.isArray(ids) || ids.some((id) => !isValidId(String(id)))) return false
  if (!ids.length) return true
  const count = await User.countDocuments({
    _id: { $in: ids },
    isActive: true,
    isDeleted: { $ne: true }
  })
  return count === new Set(ids.map(String)).size
}

function coursePayload(body) {
  const fields = [
    "title", "description", "thumbnailUrl", "category", "instructorName",
    "instructorProfile", "instructorUser", "difficulty", "durationMinutes",
    "objectives", "prerequisites", "skillsCovered", "assignedDepartments",
    "assignedEmployees", "enrollmentDeadline", "completionDeadline",
    "passingPercentage", "mandatory", "certificateAvailable", "certificateValidityDays", "language",
    "allowSelfEnrollment", "enrollmentApprovalRequired", "sequentialLearning",
    "modules"
  ]
  return Object.fromEntries(fields
    .filter((field) => body[field] !== undefined)
    .map((field) => [field, body[field]]))
}

async function canManageEnrollment(user, enrollment) {
  if (isAdminHr(user)) return true
  const employee = await findEmployee(enrollment.employee)
  return Boolean(employee && await canAccessTarget(user, employee))
}

exports.getOverview = async (req, res) => {
  try {
    const employeeIds = await getScopeIds(req.user)
    const isManagementUser = isAdminHr(req.user)
    const courseFilter = isManagementUser ? {} : { status: "Published" }
    const [courses, enrollments, certificates, sessions, attempts, submissions] = await Promise.all([
      LearningCourse.find(courseFilter).select("status mandatory assignedDepartments assignedEmployees skillsCovered durationMinutes title category").lean(),
      LearningEnrollment.find({ employee: { $in: employeeIds } })
        .populate("course", "title mandatory durationMinutes skillsCovered")
        .lean(),
      LearningCertificate.find({ employee: { $in: employeeIds }, status: "Active" }).select("_id").lean(),
      LearningSession.find({
        status: "Scheduled",
        startAt: { $gte: new Date() },
        $or: [
          { "participants.employee": { $in: employeeIds } },
          { departments: req.user.department }
        ]
      }).select("title startAt endAt type").sort({ startAt: 1 }).limit(10).lean(),
      LearningQuizAttempt.find({ employee: { $in: employeeIds }, status: { $in: ["Submitted", "Graded"] } })
        .select("percentage submittedAt").lean(),
      LearningAssignmentSubmission.find({ employee: { $in: employeeIds }, status: { $ne: "Pending" } })
        .select("status updatedAt").lean()
    ])
    const active = enrollments.filter((item) =>
      ["Enrolled", "In Progress", "Overdue"].includes(item.status)
    )
    const completed = enrollments.filter((item) => item.status === "Completed")
    const avgCompletion = enrollments.length
      ? Math.round(enrollments.reduce((sum, item) => sum + Number(item.progressPercentage || 0), 0) / enrollments.length)
      : 0
    const mandatory = enrollments.filter((item) => item.course?.mandatory)
    const now = new Date()
    const overdue = enrollments.filter((item) =>
      item.status !== "Completed" && item.dueDate && item.dueDate < now
    )

    const monthStart = new Date(now.getFullYear(), now.getMonth() - 11, 1)
    const [monthlyActivity, monthlyCompletions, byDepartment, quizPerformance, skillTrends] = await Promise.all([
      LearningEnrollment.aggregate([
        { $match: { employee: { $in: employeeIds }, lastActivityAt: { $gte: monthStart } } },
        { $addFields: { learningSeconds: { $sum: "$lessonProgress.spentSeconds" } } },
        { $group: { _id: { year: { $year: "$lastActivityAt" }, month: { $month: "$lastActivityAt" } }, learners: { $addToSet: "$employee" }, hours: { $sum: { $divide: ["$learningSeconds", 3600] } } } },
        { $sort: { "_id.year": 1, "_id.month": 1 } }
      ]),
      LearningEnrollment.aggregate([
        { $match: { employee: { $in: employeeIds }, status: "Completed", completedAt: { $gte: monthStart } } },
        { $group: { _id: { year: { $year: "$completedAt" }, month: { $month: "$completedAt" } }, completed: { $sum: 1 } } },
        { $sort: { "_id.year": 1, "_id.month": 1 } }
      ]),
      LearningEnrollment.aggregate([
        { $match: { employee: { $in: employeeIds } } },
        { $lookup: { from: "users", localField: "employee", foreignField: "_id", as: "person" } },
        { $unwind: "$person" },
        { $group: { _id: "$person.department", assigned: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } }, progress: { $avg: "$progressPercentage" } } },
        { $sort: { "_id": 1 } }
      ]),
      LearningQuizAttempt.aggregate([
        { $match: { employee: { $in: employeeIds }, status: "Graded", percentage: { $ne: null } } },
        { $group: { _id: null, average: { $avg: "$percentage" }, attempts: { $sum: 1 } } }
      ]),
      LearningEnrollment.aggregate([
        { $match: { employee: { $in: employeeIds }, status: "Completed" } },
        { $lookup: { from: "learningcourses", localField: "course", foreignField: "_id", as: "courseData" } },
        { $unwind: "$courseData" },
        { $unwind: "$courseData.skillsCovered" },
        { $group: { _id: "$courseData.skillsCovered", completions: { $sum: 1 } } },
        { $sort: { completions: -1 } },
        { $limit: 8 }
      ])
    ])
    const hours = enrollments.reduce((sum, item) => {
      const minutes = (item.lessonProgress || []).reduce((total, progress) =>
        total + Number(progress.spentSeconds || 0), 0)
      return sum + minutes / 3600
    }, 0)
    const monthLabel = ({ _id }) => new Date(_id.year, _id.month - 1, 1)
      .toLocaleDateString("en-IN", { month: "short", year: "2-digit" })
    const visibleEmployeeIds = req.user.role === "Manager" ? await getScopeIds(req.user) : [actorId(req.user)]
    const visibleCourses = isManagementUser
      ? courses
      : courses.filter((course) =>
        canAccessCourse(req.user, course) ||
        course.assignedEmployees?.some((id) =>
          visibleEmployeeIds.some((employeeId) => String(employeeId) === String(id))
        )
      )
    const result = {
      metrics: {
        totalCourses: visibleCourses.length,
        publishedCourses: visibleCourses.filter((course) => course.status === "Published").length,
        enrolledEmployees: new Set(enrollments.map((item) => String(item.employee))).size,
        activeLearners: new Set(active.map((item) => String(item.employee))).size,
        completedCourses: completed.length,
        pendingTraining: enrollments.filter((item) => ["Assigned", "Awaiting Approval", "Enrolled", "In Progress"].includes(item.status)).length,
        mandatoryTraining: mandatory.length,
        certificatesEarned: certificates.length,
        averageCompletionRate: avgCompletion,
        totalLearningHours: Math.round(hours * 10) / 10,
        upcomingSessions: sessions.length,
        overdueTraining: overdue.length
      },
      analytics: {
        monthlyActivity: monthlyActivity.map((item) => ({
          name: monthLabel(item),
          learners: item.learners.length,
          learningHours: Math.round(item.hours * 10) / 10
        })),
        completionTrends: monthlyCompletions.map((item) => ({ name: monthLabel(item), completed: item.completed })),
        departmentProgress: byDepartment.map((item) => ({
          name: item._id || "Unassigned",
          assigned: item.assigned,
          completed: item.completed,
          completionRate: Math.round(item.progress || 0)
        })),
        quizPerformance: {
          averagePercentage: Math.round(quizPerformance[0]?.average || 0),
          gradedAttempts: quizPerformance[0]?.attempts || 0
        },
        skillTrends: skillTrends.map((item) => ({ name: item._id, completions: item.completions })),
        trainingCompletionRate: enrollments.length
          ? Math.round(completed.length / enrollments.length * 100)
          : 0
      },
      upcomingSessions: sessions,
      assignmentActivity: submissions.length
    }
    res.json({ success: true, ...result })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getCourses = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    const filter = {}
    if (isAdminHr(req.user)) {
      if (["Draft", "Published", "Archived"].includes(req.query.status)) filter.status = req.query.status
    } else {
      filter.status = "Published"
      const visibleIds = req.user.role === "Manager" ? await getScopeIds(req.user) : [actorId(req.user)]
      filter.$or = [
        { allowSelfEnrollment: true, assignedEmployees: { $size: 0 }, assignedDepartments: { $size: 0 } },
        { assignedEmployees: { $in: visibleIds } },
        { assignedDepartments: req.user.department }
      ]
    }
    if (typeof req.query.category === "string" && req.query.category.trim()) {
      filter.category = req.query.category.trim().slice(0, 100)
    }
    if (["Beginner", "Intermediate", "Advanced"].includes(req.query.difficulty)) {
      filter.difficulty = req.query.difficulty
    }
    const search = escapedSearch(req.query.search)
    if (search) filter.$and = [{ $or: [{ title: { $regex: search, $options: "i" } }, { description: { $regex: search, $options: "i" } }, { skillsCovered: { $regex: search, $options: "i" } }] }]
    const sortField = ["title", "durationMinutes", "createdAt", "category"].includes(req.query.sortBy)
      ? req.query.sortBy : "createdAt"
    const sortDirection = req.query.order === "asc" ? 1 : -1
    const [courses, total] = await Promise.all([
      LearningCourse.find(filter).select(questionAnswerSelect)
        .populate("prerequisites", "courseId title status")
        .sort({ [sortField]: sortDirection }).skip(skip).limit(limit).lean(),
      LearningCourse.countDocuments(filter)
    ])
    res.json({
      success: true,
      courses: courses.map((course) => safeCourse(course, isAdminHr(req.user))),
      page,
      pages: Math.ceil(total / limit),
      total
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getCourse = async (req, res) => {
  try {
    const course = await loadCourse(req.params.id, isAdminHr(req.user))
    if (!course) return res.status(404).json({ success: false, message: "Course not found" })
    const employeeEnrollment = await LearningEnrollment.exists({
      course: course._id,
      employee: actorId(req.user),
      status: { $nin: ["Withdrawn"] }
    })
    if (!(await courseVisibleToUser(req.user, course)) && !employeeEnrollment) {
      return res.status(403).json({ success: false, message: "You cannot access this course" })
    }
    const [rating, count] = await Promise.all([
      LearningFeedback.aggregate([
        { $match: { course: course._id } },
        { $group: { _id: null, average: { $avg: "$courseRating" }, instructor: { $avg: "$instructorRating" }, content: { $avg: "$contentRating" } } }
      ]),
      LearningFeedback.countDocuments({ course: course._id })
    ])
    res.json({
      success: true,
      course: safeCourse(course, isAdminHr(req.user)),
      feedback: { count, averageRating: Math.round((rating[0]?.average || 0) * 10) / 10 }
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.createCourse = async (req, res) => {
  try {
    const error = validateCourseInput(req.body)
    if (error) return res.status(400).json({ success: false, message: error })
    const payload = coursePayload(req.body)
    if (!(await validateDepartmentNames(payload.assignedDepartments || [])) ||
        !(await validateEmployeeIds(payload.assignedEmployees || []))) {
      return res.status(400).json({ success: false, message: "Choose valid departments and active employees" })
    }
    const courseId = await Counter.findByIdAndUpdate(
      "learning_course",
      { $inc: { sequence: 1 } },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
    )
    const course = await LearningCourse.create({
      ...payload,
      courseId: `VN-LRN-${String(courseId.sequence).padStart(6, "0")}`,
      status: "Draft",
      createdBy: actorId(req.user),
      history: [{ action: "Created", changedBy: actorId(req.user) }]
    })
    res.status(201).json({ success: true, course: safeCourse(course, true) })
  } catch (error) {
    sendError(res, error)
  }
}

exports.updateCourse = async (req, res) => {
  try {
    const course = await loadCourse(req.params.id, true)
    if (!course) return res.status(404).json({ success: false, message: "Course not found" })
    if (req.body.status !== undefined) {
      return res.status(400).json({ success: false, message: "Use the course status endpoint to change publication state" })
    }
    const payload = coursePayload(req.body)
    const candidate = { ...course.toObject(), ...payload }
    const error = validateCourseInput(candidate)
    if (error) return res.status(400).json({ success: false, message: error })
    if (!(await validateDepartmentNames(candidate.assignedDepartments || [])) ||
        !(await validateEmployeeIds(candidate.assignedEmployees || []))) {
      return res.status(400).json({ success: false, message: "Choose valid departments and active employees" })
    }
    if (payload.prerequisites?.some((id) => String(id) === String(course._id))) {
      return res.status(400).json({ success: false, message: "A course cannot require itself as a prerequisite" })
    }
    for (const [field, value] of Object.entries(payload)) course[field] = value
    course.updatedBy = actorId(req.user)
    course.history.push({ action: "Updated", changedBy: actorId(req.user) })
    await course.save()
    res.json({ success: true, course: safeCourse(course, true) })
  } catch (error) {
    sendError(res, error)
  }
}

exports.changeCourseStatus = async (req, res) => {
  try {
    const course = await loadCourse(req.params.id, true)
    if (!course) return res.status(404).json({ success: false, message: "Course not found" })
    if (!["Draft", "Published", "Archived"].includes(req.body.status)) {
      return res.status(400).json({ success: false, message: "Choose Draft, Published, or Archived" })
    }
    if (req.body.status === "Published") {
      const validationError = validateCourseInput(course.toObject())
      if (validationError) return res.status(400).json({ success: false, message: validationError })
      if (!flattenLessons(course).length) {
        return res.status(409).json({ success: false, message: "Add at least one lesson before publishing" })
      }
    }
    course.status = req.body.status
    course.updatedBy = actorId(req.user)
    course.history.push({ action: req.body.status, changedBy: actorId(req.user) })
    await course.save()
    res.json({ success: true, course: safeCourse(course, true) })
  } catch (error) {
    sendError(res, error)
  }
}

function stripIds(value) {
  if (Array.isArray(value)) return value.map(stripIds)
  if (!value || typeof value !== "object" || value instanceof Date) return value
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !["_id", "id", "__v", "createdAt", "updatedAt"].includes(key))
    .map(([key, item]) => [key, stripIds(item)]))
}

exports.duplicateCourse = async (req, res) => {
  try {
    const source = await loadCourse(req.params.id, true)
    if (!source) return res.status(404).json({ success: false, message: "Course not found" })
    const counter = await Counter.findByIdAndUpdate(
      "learning_course",
      { $inc: { sequence: 1 } },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
    )
    const clone = stripIds(source.toObject())
    delete clone.history
    clone.courseId = `VN-LRN-${String(counter.sequence).padStart(6, "0")}`
    clone.title = `${source.title} (Copy)`.slice(0, 180)
    clone.status = "Draft"
    clone.assignedEmployees = []
    clone.createdBy = actorId(req.user)
    clone.updatedBy = null
    clone.history = [{ action: "Duplicated", changedBy: actorId(req.user) }]
    const course = await LearningCourse.create(clone)
    res.status(201).json({ success: true, course: safeCourse(course, true) })
  } catch (error) {
    sendError(res, error)
  }
}

exports.uploadCourseResource = async (req, res) => {
  let saved
  try {
    const course = await loadCourse(req.params.id, true)
    if (!course) return res.status(404).json({ success: false, message: "Course not found" })
    if (course.status !== "Draft") {
      return res.status(409).json({ success: false, message: "Unpublish the course before changing its resources" })
    }
    if (req.body.purpose === "thumbnail" && !req.file?.mimetype.startsWith("image/")) {
      return res.status(400).json({ success: false, message: "Course thumbnails must be image files" })
    }
    saved = await saveLearningFile(req.file)
    if (req.body.purpose === "thumbnail") {
      if (course.thumbnailKey) {
        course.resources = course.resources.filter((resource) => resource.key !== course.thumbnailKey)
      }
      course.thumbnailKey = saved.key
      course.resources.push(saved)
    } else if (req.body.lessonId) {
      const lesson = await loadLesson(course, req.body.lessonId)
      if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found" })
      lesson.resources.push(saved)
    } else {
      course.resources.push(saved)
    }
    course.updatedBy = actorId(req.user)
    course.history.push({ action: "Resource uploaded", changedBy: actorId(req.user) })
    await course.save()
    res.status(201).json({ success: true, resource: saved, course: safeCourse(course, true) })
  } catch (error) {
    if (saved?.key) {
      try {
        await removeLearningFile(saved.key)
      } catch (cleanupError) {
        console.error("Learning upload cleanup failed:", cleanupError?.name || "Error")
      }
    }
    sendError(res, error)
  }
}

exports.downloadCourseResource = async (req, res) => {
  try {
    const course = await loadCourse(req.params.id)
    if (!course) return res.status(404).json({ success: false, message: "Course not found" })
    const resource = [
      ...(course.resources || []),
      ...flattenLessons(course).flatMap((lesson) => lesson.resources || [])
    ].find((item) => item.key === req.params.key)
    if (!resource) return res.status(404).json({ success: false, message: "Resource not found" })
    const enrolled = await LearningEnrollment.exists({
      course: course._id,
      employee: actorId(req.user),
      status: { $nin: ["Withdrawn"] }
    })
    const canAccess = await courseVisibleToUser(req.user, course) || Boolean(enrolled)
    if (!canAccess) return res.status(403).json({ success: false, message: "You cannot access this resource" })
    const filePath = getLearningFilePath(resource.key)
    if (!filePath) return res.status(404).json({ success: false, message: "Resource is unavailable" })
    res.setHeader("X-Content-Type-Options", "nosniff")
    res.setHeader("Content-Type", resource.mimeType)
    res.setHeader("Content-Disposition", `attachment; filename="${resource.name.replace(/["\\\r\n]/g, "_")}"`)
    res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) sendError(res, error)
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getCourseThumbnail = async (req, res) => {
  try {
    const course = await loadCourse(req.params.id)
    if (!course || !course.thumbnailKey) return res.status(404).end()
    if (!(await courseVisibleToUser(req.user, course))) return res.status(403).end()
    const resource = course.resources.find((item) => item.key === course.thumbnailKey)
    const filePath = getLearningFilePath(course.thumbnailKey)
    if (!resource || !filePath) return res.status(404).end()
    res.setHeader("X-Content-Type-Options", "nosniff")
    res.setHeader("Content-Type", resource.mimeType)
    res.setHeader("Cache-Control", "private, max-age=300")
    res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) sendError(res, error)
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getEnrollments = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    const ids = req.user.role === "Employee"
      ? [actorId(req.user)]
      : await getScopeIds(req.user)
    const filter = { employee: { $in: ids } }
    if (req.query.status && ["Assigned", "Awaiting Approval", "Enrolled", "In Progress", "Completed", "Overdue", "Withdrawn"].includes(req.query.status)) {
      filter.status = req.query.status
    }
    if (req.query.courseId) {
      if (!isValidId(req.query.courseId)) return res.status(400).json({ success: false, message: "Invalid course ID" })
      filter.course = req.query.courseId
    }
    const [enrollments, total] = await Promise.all([
      LearningEnrollment.find(filter)
        .populate("course", "courseId title category difficulty durationMinutes mandatory status completionDeadline")
        .populate("employee", employeeFields)
        .sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      LearningEnrollment.countDocuments(filter)
    ])
    const results = enrollments.map((enrollment) => {
      if (!isAdminHr(req.user)) delete enrollment.employee?.profilePhoto
      return enrollment
    })
    res.json({ success: true, enrollments: results, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.enrollCourse = async (req, res) => {
  try {
    const course = await loadCourse(req.params.courseId, true)
    if (!course) return res.status(404).json({ success: false, message: "Course not found" })
    const employeeId = req.user.role === "Employee"
      ? actorId(req.user)
      : req.body.employeeId || actorId(req.user)
    const employee = await getAuthorizedEmployee(req, String(employeeId))
    if (!employee) return res.status(403).json({ success: false, message: "You cannot enroll this employee" })
    if (!canAccessCourse({ ...req.user.toObject(), _id: employee._id }, course)) {
      return res.status(403).json({ success: false, message: "This course is not available to the employee" })
    }
    const completedCourses = await getCompletedCourseIds(employee._id)
    if (!canEnroll(course, completedCourses)) {
      return res.status(409).json({ success: false, message: "Course is unpublished, past its enrollment deadline, or has unmet prerequisites" })
    }
    const status = course.enrollmentApprovalRequired && !isAdminHr(req.user)
      ? "Awaiting Approval"
      : "Enrolled"
    const enrollment = await LearningEnrollment.create({
      course: course._id,
      employee: employee._id,
      assignedBy: String(employee._id) === String(actorId(req.user)) ? null : actorId(req.user),
      status,
      dueDate: course.completionDeadline,
      history: [{ status, changedBy: actorId(req.user), note: "Course enrollment created" }]
    })
    res.status(201).json({ success: true, enrollment })
  } catch (error) {
    sendError(res, error)
  }
}

exports.assignCourse = async (req, res) => {
  try {
    const course = await loadCourse(req.params.courseId, true)
    if (!course || course.status !== "Published") {
      return res.status(404).json({ success: false, message: "Published course not found" })
    }
    const employeeIds = Array.isArray(req.body.employeeIds)
      ? [...new Set(req.body.employeeIds.map(String))]
      : []
    const departments = Array.isArray(req.body.departments) ? [...new Set(req.body.departments)] : []
    if (!employeeIds.length && !departments.length) {
      return res.status(400).json({ success: false, message: "Select employees or departments to assign training" })
    }
    if (departments.length) {
      if (!(await validateDepartmentNames(departments))) {
        return res.status(400).json({ success: false, message: "Choose existing departments" })
      }
      if (!isAdminHr(req.user) && departments.some((name) => name !== req.user.department)) {
        return res.status(403).json({ success: false, message: "Managers may only assign training in their department" })
      }
      const departmentEmployees = await User.find({
        department: { $in: departments },
        isActive: true,
        isDeleted: { $ne: true }
      }).distinct("_id")
      employeeIds.push(...departmentEmployees.map(String))
    }
    const uniqueEmployeeIds = [...new Set(employeeIds)]
    if (uniqueEmployeeIds.length > 500 || !(await validateEmployeeIds(uniqueEmployeeIds))) {
      return res.status(400).json({ success: false, message: "Choose at most 500 active employees" })
    }
    const records = []
    for (const employeeId of uniqueEmployeeIds) {
      const employee = await getAuthorizedEmployee(req, employeeId)
      if (!employee) return res.status(403).json({ success: false, message: "One or more employees are outside your authorized team" })
      if (!canAccessCourse({ ...req.user.toObject(), _id: employee._id }, course)) {
        return res.status(403).json({ success: false, message: `${employee.name} is not eligible for this course` })
      }
      const existing = await LearningEnrollment.findOne({ course: course._id, employee: employee._id })
      if (existing) {
        records.push(existing)
        continue
      }
      const enrollment = await LearningEnrollment.create({
        course: course._id,
        employee: employee._id,
        assignedBy: actorId(req.user),
        status: course.enrollmentApprovalRequired && !isAdminHr(req.user) ? "Awaiting Approval" : "Assigned",
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : course.completionDeadline,
        history: [{ status: "Assigned", changedBy: actorId(req.user), note: "Training assigned" }]
      })
      records.push(enrollment)
    }
    res.status(201).json({ success: true, assigned: records.length, enrollments: records })
  } catch (error) {
    sendError(res, error)
  }
}

exports.decideEnrollment = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid enrollment ID" })
    const enrollment = await LearningEnrollment.findById(req.params.id)
    if (!enrollment) return res.status(404).json({ success: false, message: "Enrollment not found" })
    if (!(await canManageEnrollment(req.user, enrollment))) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    if (enrollment.status !== "Awaiting Approval" || !["Approved", "Rejected"].includes(req.body.decision)) {
      return res.status(409).json({ success: false, message: "This enrollment cannot be decided" })
    }
    enrollment.status = req.body.decision === "Approved" ? "Enrolled" : "Withdrawn"
    enrollment.history.push({
      status: enrollment.status,
      changedBy: actorId(req.user),
      note: String(req.body.note || "").slice(0, 500)
    })
    await enrollment.save()
    res.json({ success: true, enrollment })
  } catch (error) {
    sendError(res, error)
  }
}

exports.withdrawEnrollment = async (req, res) => {
  try {
    const result = await getEnrollmentForUser(req, req.params.id)
    if (result.error) return res.status(result.status).json({ success: false, message: result.error })
    const { enrollment } = result
    if (String(enrollment.employee) !== String(actorId(req.user)) && !isAdminHr(req.user)) {
      return res.status(403).json({ success: false, message: "Only the learner can withdraw" })
    }
    if (["Completed", "Withdrawn"].includes(enrollment.status)) {
      return res.status(409).json({ success: false, message: "Completed or withdrawn enrollment cannot be changed" })
    }
    enrollment.status = "Withdrawn"
    enrollment.history.push({ status: "Withdrawn", changedBy: actorId(req.user) })
    await enrollment.save()
    res.json({ success: true, enrollment })
  } catch (error) {
    sendError(res, error)
  }
}

exports.updateLessonProgress = async (req, res) => {
  try {
    const result = await getEnrollmentForUser(req, req.params.id, { withAnswers: true })
    if (result.error) return res.status(result.status).json({ success: false, message: result.error })
    const { enrollment, course } = result
    if (String(enrollment.employee) !== String(actorId(req.user))) {
      return res.status(403).json({ success: false, message: "Only the enrolled learner can record lesson progress" })
    }
    if (["Withdrawn", "Awaiting Approval"].includes(enrollment.status)) {
      return res.status(409).json({ success: false, message: "This enrollment is not active" })
    }
    const lesson = await loadLesson(course, req.body.lessonId)
    if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found" })
    const allLessons = flattenLessons(course)
    const lessonIndex = allLessons.findIndex((item) => String(item._id) === String(lesson._id))
    if (course.sequentialLearning) {
      const previousLessons = allLessons.slice(0, lessonIndex).filter((item) => item.mandatory)
      const missingPrevious = previousLessons.some((item) =>
        !enrollment.lessonProgress.some((progress) =>
          String(progress.lesson) === String(item._id) && progress.completedAt
        )
      )
      if (missingPrevious) return res.status(409).json({ success: false, message: "Complete earlier mandatory lessons first" })
    }
    const progress = lessonProgress(enrollment, lesson._id)
    const now = new Date()
    if (req.body.playbackPositionSeconds !== undefined) {
      const requested = Number(req.body.playbackPositionSeconds)
      if (!Number.isFinite(requested) || requested < 0 ||
          requested > (Number(lesson.durationMinutes || 0) * 60 + 15)) {
        return res.status(400).json({ success: false, message: "Invalid playback position" })
      }
      const elapsedSeconds = progress.lastPlaybackAt
        ? Math.max(0, (now.getTime() - progress.lastPlaybackAt.getTime()) / 1000)
        : requested
      const maximumAllowed = progress.playbackPositionSeconds + elapsedSeconds * 1.5 + 15
      if (requested > maximumAllowed) {
        return res.status(409).json({ success: false, message: "Playback progress advanced too quickly; continue the lesson before saving" })
      }
      const addedSeconds = Math.max(0, Math.min(
        requested - progress.playbackPositionSeconds,
        elapsedSeconds * 1.5 + 15
      ))
      progress.playbackPositionSeconds = Math.max(progress.playbackPositionSeconds, requested)
      progress.spentSeconds = Number(progress.spentSeconds || 0) + addedSeconds
      progress.lastPlaybackAt = now
    }
    if (typeof req.body.bookmarked === "boolean") progress.bookmarked = req.body.bookmarked
    if (typeof req.body.notes === "string") progress.notes = req.body.notes.slice(0, 5000)
    if (req.body.markComplete === true) {
      if (lesson.type === "Video" &&
          progress.playbackPositionSeconds < Number(lesson.durationMinutes || 0) * 60 * 0.8) {
        return res.status(409).json({ success: false, message: "Watch at least 80% of the video before completing this lesson" })
      }
      if (lesson.type === "Quiz") {
        const passedAttempt = await LearningQuizAttempt.exists({
          enrollment: enrollment._id,
          lesson: lesson._id,
          status: "Graded",
          passed: true
        })
        if (!passedAttempt) return res.status(409).json({ success: false, message: "Pass the quiz before completing this lesson" })
      }
      if (lesson.type === "Assignment") {
        const submission = await LearningAssignmentSubmission.findOne({
          enrollment: enrollment._id,
          lesson: lesson._id,
          status: "Graded"
        }).select("marks")
        if (!submission || submission.marks < lesson.assignment.maximumMarks * course.passingPercentage / 100) {
          return res.status(409).json({ success: false, message: "Submit and pass the assignment before completing this lesson" })
        }
      }
      progress.completedAt = progress.completedAt || now
    }
    enrollment.startedAt = enrollment.startedAt || now
    await enrollment.save()
    await refreshEnrollmentProgress(enrollment, course, actorId(req.user))
    res.json({
      success: true,
      enrollment: enrollment.toObject(),
      progress: enrollment.progressPercentage
    })
  } catch (error) {
    sendError(res, error)
  }
}

function shuffle(items) {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = crypto.randomInt(index + 1)
    ;[result[index], result[swapIndex]] = [result[swapIndex], result[index]]
  }
  return result
}

function prepareQuizSnapshot(lesson) {
  let questions = lesson.quiz.questions.map((question) => {
    const options = [...(question.options || [])]
    let correctOptions = [...(question.correctOptions || [])]
    if (lesson.quiz.randomizeAnswers && options.length > 1) {
      const order = shuffle(options.map((_, index) => index))
      const optionMap = new Map(order.map((originalIndex, shuffledIndex) => [originalIndex, shuffledIndex]))
      correctOptions = correctOptions.map((index) => optionMap.get(Number(index)))
      return {
        question: question._id,
        prompt: question.prompt,
        type: question.type,
        options: order.map((index) => options[index]),
        correctOptions,
        correctText: question.correctText || "",
        explanation: question.explanation || "",
        marks: question.marks
      }
    }
    return {
      question: question._id,
      prompt: question.prompt,
      type: question.type,
      options,
      correctOptions,
      correctText: question.correctText || "",
      explanation: question.explanation || "",
      marks: question.marks
    }
  })
  if (lesson.quiz.randomizeQuestions) questions = shuffle(questions)
  return questions
}

function learnerQuizQuestions(attempt) {
  return attempt.questionSnapshot.map((question) => ({
    question: question.question,
    prompt: question.prompt,
    type: question.type,
    options: question.options,
    marks: question.marks
  }))
}

function validateQuizResponses(attempt, answers) {
  if (!Array.isArray(answers) || answers.length > attempt.questionSnapshot.length) {
    return "Provide valid quiz answers"
  }
  const questionById = new Map(attempt.questionSnapshot.map((question) => [String(question.question), question]))
  const seen = new Set()
  for (const response of answers) {
    const questionId = String(response?.questionId || "")
    const question = questionById.get(questionId)
    if (!question || seen.has(questionId)) return "Quiz answers contain an invalid or duplicate question"
    seen.add(questionId)
    if (question.type === "Short Answer") {
      if (response.answer !== null && response.answer !== undefined &&
          (typeof response.answer !== "string" || response.answer.length > 5000)) {
        return "Short-answer responses must be text up to 5000 characters"
      }
    } else {
      const values = Array.isArray(response.answer) ? response.answer : [response.answer]
      if (values.some((value) =>
        !Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) >= question.options.length
      )) return "Choose valid answer options"
      if (question.type !== "Multiple Choice" && values.length > 1) {
        return "This question accepts only one answer"
      }
    }
  }
  return null
}

function quizResultVisible(attempt, lesson, enrollment, now = new Date()) {
  if (attempt.status !== "Graded") return false
  if (lesson.quiz.resultVisibility === "After Course Completion") {
    return enrollment.status === "Completed"
  }
  if (lesson.quiz.resultVisibility === "After Deadline") {
    return !lesson.quiz.deadline || new Date(now) >= new Date(lesson.quiz.deadline)
  }
  return true
}

exports.startQuiz = async (req, res) => {
  try {
    const result = await getEnrollmentForUser(req, req.params.id, { withAnswers: true })
    if (result.error) return res.status(result.status).json({ success: false, message: result.error })
    const { enrollment, course } = result
    if (String(enrollment.employee) !== String(actorId(req.user))) {
      return res.status(403).json({ success: false, message: "Only the enrolled learner can start a quiz" })
    }
    if (["Withdrawn", "Awaiting Approval", "Completed"].includes(enrollment.status)) {
      return res.status(409).json({ success: false, message: "This enrollment cannot start a quiz" })
    }
    const lesson = await loadLesson(course, req.params.lessonId)
    if (!lesson || lesson.type !== "Quiz" || !lesson.quiz.questions.length) {
      return res.status(404).json({ success: false, message: "Quiz not found" })
    }
    if (lesson.quiz.deadline && new Date() > lesson.quiz.deadline) {
      return res.status(409).json({ success: false, message: "The quiz deadline has passed" })
    }
    if (course.sequentialLearning) {
      const lessons = flattenLessons(course)
      const index = lessons.findIndex((item) => String(item._id) === String(lesson._id))
      const previousMissing = lessons.slice(0, index).some((item) =>
        item.mandatory && !enrollment.lessonProgress.some((progress) =>
          String(progress.lesson) === String(item._id) && progress.completedAt
        )
      )
      if (previousMissing) return res.status(409).json({ success: false, message: "Complete earlier mandatory lessons first" })
    }
    const existing = await LearningQuizAttempt.find({
      enrollment: enrollment._id,
      lesson: lesson._id
    }).sort({ attemptNumber: -1 })
    const activeAttempt = existing.find((attempt) => attempt.status === "Started")
    if (activeAttempt) {
      if (!isAttemptExpired(activeAttempt)) {
        return res.json({
          success: true,
          attempt: safeAttempt(activeAttempt, false),
          questions: learnerQuizQuestions(activeAttempt),
          resumed: true
        })
      }
      activeAttempt.status = "Expired"
      await activeAttempt.save()
    }
    const completedAttempts = existing.filter((attempt) => attempt.status !== "Started").length
    if (completedAttempts >= lesson.quiz.maximumAttempts ||
        (!lesson.quiz.allowRetake && completedAttempts > 0)) {
      return res.status(409).json({ success: false, message: "No quiz attempts remain" })
    }
    const startedAt = new Date()
    const expiresAt = lesson.quiz.timeLimitMinutes > 0
      ? new Date(startedAt.getTime() + lesson.quiz.timeLimitMinutes * 60000)
      : null
    const snapshot = prepareQuizSnapshot(lesson)
    const attempt = await LearningQuizAttempt.create({
      enrollment: enrollment._id,
      course: course._id,
      employee: actorId(req.user),
      lesson: lesson._id,
      attemptNumber: completedAttempts + 1,
      startedAt,
      expiresAt,
      questionSnapshot: snapshot
    })
    enrollment.startedAt = enrollment.startedAt || startedAt
    enrollment.lastActivityAt = startedAt
    await enrollment.save()
    res.status(201).json({
      success: true,
      attempt: safeAttempt(attempt, false),
      questions: learnerQuizQuestions(attempt),
      resumed: false
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.saveQuizAnswers = async (req, res) => {
  try {
    if (!isValidId(req.params.attemptId)) return res.status(400).json({ success: false, message: "Invalid attempt ID" })
    const attempt = await LearningQuizAttempt.findById(req.params.attemptId)
    if (!attempt) return res.status(404).json({ success: false, message: "Quiz attempt not found" })
    if (String(attempt.employee) !== String(actorId(req.user))) {
      return res.status(403).json({ success: false, message: "Only the learner can save answers" })
    }
    if (attempt.status !== "Started") return res.status(409).json({ success: false, message: "This quiz attempt is already closed" })
    if (isAttemptExpired(attempt)) {
      attempt.status = "Expired"
      await attempt.save()
      return res.status(409).json({ success: false, message: "Quiz time has expired" })
    }
    const validationError = validateQuizResponses(attempt, req.body.answers)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    attempt.responses = req.body.answers.map((answer) => ({
      question: answer.questionId,
      answer: answer.answer,
      markedForReview: Boolean(answer.markedForReview)
    }))
    await attempt.save()
    res.json({
      success: true,
      savedAt: new Date(),
      attempt: safeAttempt(attempt, false)
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.submitQuiz = async (req, res) => {
  try {
    if (!isValidId(req.params.attemptId)) return res.status(400).json({ success: false, message: "Invalid attempt ID" })
    const attempt = await LearningQuizAttempt.findById(req.params.attemptId)
    if (!attempt) return res.status(404).json({ success: false, message: "Quiz attempt not found" })
    if (String(attempt.employee) !== String(actorId(req.user))) {
      return res.status(403).json({ success: false, message: "Only the learner can submit this attempt" })
    }
    if (attempt.status !== "Started") return res.status(409).json({ success: false, message: "This quiz attempt has already been submitted" })
    if (isAttemptExpired(attempt)) {
      attempt.status = "Expired"
      attempt.submittedAt = new Date()
      await attempt.save()
    } else {
      const answerPayload = req.body.answers ?? attempt.responses.map((response) => ({
        questionId: response.question,
        answer: response.answer,
        markedForReview: response.markedForReview
      }))
      const validationError = validateQuizResponses(attempt, answerPayload)
      if (validationError) return res.status(400).json({ success: false, message: validationError })
      attempt.responses = answerPayload.map((answer) => ({
        question: answer.questionId,
        answer: answer.answer,
        markedForReview: Boolean(answer.markedForReview)
      }))
      const course = await loadCourse(attempt.course, true)
      const lesson = await loadLesson(course, attempt.lesson)
      const score = gradeQuiz(attempt.questionSnapshot, attempt.responses, {
        negativeMarking: lesson?.quiz.negativeMarking,
        passingPercentage: lesson?.quiz.passingPercentage
      })
      attempt.score = score.score
      attempt.totalMarks = score.totalMarks
      attempt.percentage = score.percentage
      attempt.manualGradingRequired = score.manualGradingRequired
      attempt.passed = score.manualGradingRequired ? null : score.passed
      attempt.status = score.manualGradingRequired ? "Submitted" : "Graded"
      attempt.submittedAt = new Date()
      await attempt.save()
      const enrollment = await LearningEnrollment.findById(attempt.enrollment)
      if (score.passed && enrollment) {
        const progress = lessonProgress(enrollment, attempt.lesson)
        progress.completedAt = progress.completedAt || new Date()
        await enrollment.save()
        await refreshEnrollmentProgress(enrollment, course, actorId(req.user))
      }
      const canShowResult = lesson && enrollment &&
        quizResultVisible(attempt, lesson, enrollment)
      return res.json({
        success: true,
        attempt: safeAttempt(attempt, canShowResult),
        results: canShowResult ? score.results : undefined,
        resultHidden: !canShowResult,
        message: score.manualGradingRequired
          ? "Your assessment includes short answers and is awaiting instructor review"
          : score.passed ? "Assessment passed" : "Assessment submitted"
      })
    }
    res.status(409).json({ success: false, message: "Quiz time has expired; the attempt was closed" })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getQuizAttempts = async (req, res) => {
  try {
    const result = await getEnrollmentForUser(req, req.params.id)
    if (result.error) return res.status(result.status).json({ success: false, message: result.error })
    if (String(result.enrollment.employee) !== String(actorId(req.user)) &&
        !(await canManageEnrollment(req.user, result.enrollment))) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    const lesson = await loadLesson(result.course, req.params.lessonId)
    if (!lesson || lesson.type !== "Quiz") return res.status(404).json({ success: false, message: "Quiz not found" })
    const attempts = await LearningQuizAttempt.find({
      enrollment: result.enrollment._id,
      lesson: lesson._id
    }).sort({ attemptNumber: -1 }).lean()
    const data = attempts.map((attempt) => {
      const visible = isAdminHr(req.user) ||
        (String(attempt.employee) === String(actorId(req.user)) &&
          quizResultVisible(attempt, lesson, result.enrollment))
      const item = { ...attempt }
      delete item.questionSnapshot
      delete item.responses
      if (!visible) {
        delete item.score
        delete item.totalMarks
        delete item.percentage
        delete item.passed
      }
      return item
    })
    res.json({ success: true, attempts: data })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getPendingQuizAttempts = async (req, res) => {
  try {
    const employeeIds = await getScopeIds(req.user)
    const attempts = await LearningQuizAttempt.find({
      employee: { $in: employeeIds },
      status: "Submitted",
      manualGradingRequired: true
    })
      .populate("employee", employeeFields)
      .populate("course", "courseId title")
      .sort({ submittedAt: 1 })
      .limit(200)
      .lean()
    res.json({
      success: true,
      attempts: attempts.map((attempt) => ({
        _id: attempt._id,
        employee: attempt.employee,
        course: attempt.course,
        lesson: attempt.lesson,
        attemptNumber: attempt.attemptNumber,
        submittedAt: attempt.submittedAt,
        score: attempt.score,
        totalMarks: attempt.totalMarks,
        questions: attempt.questionSnapshot.map((question) => ({
          question: question.question,
          prompt: question.prompt,
          response: attempt.responses.find((response) =>
            String(response.question) === String(question.question)
          )?.answer,
          gradingGuide: question.correctText,
          marks: question.marks
        }))
      }))
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.gradeQuizAttempt = async (req, res) => {
  try {
    if (!isValidId(req.params.attemptId)) return res.status(400).json({ success: false, message: "Invalid attempt ID" })
    const attempt = await LearningQuizAttempt.findById(req.params.attemptId)
    if (!attempt) return res.status(404).json({ success: false, message: "Quiz attempt not found" })
    if (!(await canManageEnrollment(req.user, { employee: attempt.employee }))) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    if (attempt.status !== "Submitted" || !attempt.manualGradingRequired ||
        !Number.isFinite(Number(req.body.score)) || Number(req.body.score) < 0 ||
        Number(req.body.score) > attempt.totalMarks) {
      return res.status(400).json({ success: false, message: "Provide a valid score for a pending manual assessment" })
    }
    const course = await loadCourse(attempt.course, true)
    const lesson = await loadLesson(course, attempt.lesson)
    if (!lesson) return res.status(404).json({ success: false, message: "Quiz not found" })
    attempt.score = Number(req.body.score)
    attempt.percentage = attempt.totalMarks
      ? Math.round(attempt.score / attempt.totalMarks * 10000) / 100
      : 0
    attempt.passed = attempt.percentage >= lesson.quiz.passingPercentage
    attempt.status = "Graded"
    await attempt.save()
    if (attempt.passed) {
      const enrollment = await LearningEnrollment.findById(attempt.enrollment)
      const progress = lessonProgress(enrollment, attempt.lesson)
      progress.completedAt = progress.completedAt || new Date()
      await enrollment.save()
      await refreshEnrollmentProgress(enrollment, course, actorId(req.user))
    }
    res.json({ success: true, attempt: safeAttempt(attempt, true) })
  } catch (error) {
    sendError(res, error)
  }
}

exports.submitAssignment = async (req, res) => {
  try {
    const result = await getEnrollmentForUser(req, req.params.id)
    if (result.error) return res.status(result.status).json({ success: false, message: result.error })
    const { enrollment, course } = result
    if (String(enrollment.employee) !== String(actorId(req.user))) {
      return res.status(403).json({ success: false, message: "Only the enrolled learner can submit work" })
    }
    if (["Withdrawn", "Awaiting Approval", "Completed"].includes(enrollment.status)) {
      return res.status(409).json({ success: false, message: "This enrollment cannot accept a submission" })
    }
    const lesson = await loadLesson(course, req.params.lessonId)
    if (!lesson || lesson.type !== "Assignment") return res.status(404).json({ success: false, message: "Assignment not found" })
    const assignment = lesson.assignment
    const extension = req.file ? path.extname(req.file.originalname || "").toLowerCase() : ""
    if (req.file && !assignment.allowedExtensions.includes(extension)) {
      return res.status(400).json({ success: false, message: "This assignment does not allow the uploaded file type" })
    }
    const late = assignment.dueDate && new Date() > assignment.dueDate
    if (late && !assignment.allowLateSubmission) {
      return res.status(409).json({ success: false, message: "The assignment deadline has passed" })
    }
    if (req.body.text && !assignment.allowedTypes.includes("Text")) {
      return res.status(400).json({ success: false, message: "Text submissions are not allowed" })
    }
    if (req.file && !assignment.allowedTypes.includes("File")) {
      return res.status(400).json({ success: false, message: "File submissions are not allowed" })
    }
    if (!req.file && (!req.body.text || !req.body.text.trim())) {
      return res.status(400).json({ success: false, message: "Add text or attach a submission file" })
    }
    const existing = await LearningAssignmentSubmission.findOne({
      enrollment: enrollment._id,
      lesson: lesson._id
    })
    if (existing?.revisions.length && !assignment.allowResubmission) {
      return res.status(409).json({ success: false, message: "Resubmission is not allowed" })
    }
    let file
    if (req.file) file = await saveLearningFile(req.file)
    const submission = existing || new LearningAssignmentSubmission({
      enrollment: enrollment._id,
      course: course._id,
      employee: enrollment.employee,
      lesson: lesson._id,
      history: []
    })
    submission.revisions.push({
      text: req.body.text || "",
      fileKey: file?.key || "",
      fileName: file?.name || "",
      mimeType: file?.mimeType || "",
      isLate: Boolean(late)
    })
    submission.status = "Submitted"
    submission.marks = null
    submission.feedback = ""
    submission.gradedBy = null
    submission.gradedAt = null
    submission.history.push({
      status: "Submitted",
      changedBy: actorId(req.user),
      note: late ? "Late submission" : "Assignment submitted"
    })
    await submission.save()
    enrollment.lastActivityAt = new Date()
    enrollment.startedAt = enrollment.startedAt || new Date()
    await enrollment.save()
    res.status(201).json({
      success: true,
      submission: {
        _id: submission._id,
        status: submission.status,
        revisions: submission.revisions.map(({ fileKey, ...revision }) => revision),
        updatedAt: submission.updatedAt
      }
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getAssignmentSubmissions = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    const employeeIds = req.user.role === "Employee" ? [actorId(req.user)] : await getScopeIds(req.user)
    const filter = { employee: { $in: employeeIds } }
    if (req.user.role === "Employee" && req.query.status) filter.status = req.query.status
    const [submissions, total] = await Promise.all([
      LearningAssignmentSubmission.find(filter)
        .populate("course", "courseId title")
        .populate("employee", employeeFields)
        .sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      LearningAssignmentSubmission.countDocuments(filter)
    ])
    const output = submissions.map((submission) => {
      submission.revisions = submission.revisions.map(({ fileKey, ...revision }) => revision)
      if (!isAdminHr(req.user) && req.user.role === "Employee") delete submission.employee
      return submission
    })
    res.json({ success: true, submissions: output, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.downloadAssignmentRevision = async (req, res) => {
  try {
    if (!isValidId(req.params.id) || !isValidId(req.params.revisionId)) {
      return res.status(400).json({ success: false, message: "Invalid submission ID" })
    }
    const submission = await LearningAssignmentSubmission.findById(req.params.id)
    if (!submission) return res.status(404).json({ success: false, message: "Submission not found" })
    const revision = submission.revisions.id(req.params.revisionId)
    if (!revision?.fileKey) return res.status(404).json({ success: false, message: "Submission file not found" })
    if (String(submission.employee) !== String(actorId(req.user)) &&
        !(await canManageEnrollment(req.user, { employee: submission.employee }))) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    const filePath = getLearningFilePath(revision.fileKey)
    if (!filePath) return res.status(404).json({ success: false, message: "File is unavailable" })
    res.setHeader("X-Content-Type-Options", "nosniff")
    res.setHeader("Content-Type", revision.mimeType || "application/octet-stream")
    res.download(filePath, revision.fileName || "assignment-submission", (error) => {
      if (error && !res.headersSent) sendError(res, error)
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.gradeAssignment = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid submission ID" })
    const submission = await LearningAssignmentSubmission.findById(req.params.id)
    if (!submission) return res.status(404).json({ success: false, message: "Submission not found" })
    if (!(await canManageEnrollment(req.user, submission))) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }
    const course = await loadCourse(submission.course)
    const lesson = await loadLesson(course, submission.lesson)
    const marks = Number(req.body.marks)
    if (!lesson || !Number.isFinite(marks) || marks < 0 || marks > lesson.assignment.maximumMarks ||
        typeof req.body.feedback !== "string" || req.body.feedback.length > 5000) {
      return res.status(400).json({ success: false, message: "Provide valid marks and instructor feedback" })
    }
    const passingMarks = lesson.assignment.maximumMarks * course.passingPercentage / 100
    const passed = marks >= passingMarks
    submission.marks = marks
    submission.feedback = req.body.feedback.trim()
    submission.gradedBy = actorId(req.user)
    submission.gradedAt = new Date()
    submission.status = req.body.decision === "Revision Required" || !passed
      ? "Revision Required"
      : "Graded"
    submission.history.push({
      status: submission.status,
      changedBy: actorId(req.user),
      note: submission.feedback
    })
    await submission.save()
    if (submission.status === "Graded") {
      const enrollment = await LearningEnrollment.findById(submission.enrollment)
      const progress = lessonProgress(enrollment, submission.lesson)
      progress.completedAt = progress.completedAt || new Date()
      await enrollment.save()
      await refreshEnrollmentProgress(enrollment, course, actorId(req.user))
    }
    res.json({
      success: true,
      submission: {
        _id: submission._id,
        status: submission.status,
        marks: submission.marks,
        feedback: submission.feedback,
        gradedAt: submission.gradedAt
      }
    })
  } catch (error) {
    sendError(res, error)
  }
}

function normalizePathCourses(items) {
  if (!Array.isArray(items) || items.length > 100) return null
  const seen = new Set()
  const courses = []
  for (const [position, item] of items.entries()) {
    const courseId = String(item?.courseId || item?.course || "")
    if (!isValidId(courseId) || seen.has(courseId)) return null
    seen.add(courseId)
    const prerequisites = item.prerequisites || []
    if (!Array.isArray(prerequisites) || prerequisites.some((id) => !isValidId(String(id)))) return null
    courses.push({ course: courseId, position, prerequisites })
  }
  return courses
}

exports.getLearningPaths = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    const filter = { active: true }
    if (!isAdminHr(req.user)) {
      const visibleEmployeeIds = req.user.role === "Manager"
        ? await getScopeIds(req.user)
        : [actorId(req.user)]
      filter.$or = [
        { assignedDepartments: req.user.department },
        { _id: { $in: await LearningPathAssignment.find({
          employee: { $in: visibleEmployeeIds }, active: true
        }).distinct("path") } }
      ]
    }
    const [paths, total] = await Promise.all([
      LearningPath.find(filter).populate("courses.course", "courseId title durationMinutes status")
        .sort({ title: 1 }).skip(skip).limit(limit).lean(),
      LearningPath.countDocuments(filter)
    ])
    const assignments = await LearningPathAssignment.find({
      employee: actorId(req.user),
      active: true,
      path: { $in: paths.map((path) => path._id) }
    }).select("path deadline").lean()
    const assignmentByPath = new Map(assignments.map((item) => [String(item.path), item]))
    const pathProgress = await Promise.all(paths.map(async (path) => {
      const assignment = assignmentByPath.get(String(path._id))
      const courseIds = path.courses.map((item) => item.course?._id).filter(Boolean)
      const completedIds = await LearningEnrollment.find({
        employee: actorId(req.user),
        course: { $in: courseIds },
        status: "Completed"
      }).distinct("course")
      const completed = new Set(completedIds.map(String))
      const progress = courseIds.length ? Math.round(completed.size / courseIds.length * 100) : 0
      return {
        ...path,
        assignment: assignment || null,
        progress,
        currentCourse: [...path.courses]
          .sort((left, right) => left.position - right.position)
          .find((item) => item.course && !completed.has(String(item.course._id)))?.course || null,
        completedCourseCount: completed.size
      }
    }))
    res.json({ success: true, paths: pathProgress, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.createLearningPath = async (req, res) => {
  try {
    if (typeof req.body.title !== "string" || !req.body.title.trim() ||
        req.body.title.trim().length > 160 || typeof req.body.description !== "string" ||
        req.body.description.length > 3000) {
      return res.status(400).json({ success: false, message: "Enter a valid path title and description" })
    }
    const courses = normalizePathCourses(req.body.courses)
    if (!courses || !courses.length) {
      return res.status(400).json({ success: false, message: "Add at least one valid course in sequence" })
    }
    const courseDocs = await LearningCourse.find({
      _id: { $in: courses.map((item) => item.course) },
      status: "Published"
    }).select("_id")
    if (courseDocs.length !== courses.length) {
      return res.status(400).json({ success: false, message: "Learning paths can include published courses only" })
    }
    if (!(await validateDepartmentNames(req.body.assignedDepartments || []))) {
      return res.status(400).json({ success: false, message: "Choose existing departments" })
    }
    const path = await LearningPath.create({
      title: req.body.title.trim(),
      description: req.body.description,
      skills: Array.isArray(req.body.skills) ? req.body.skills.slice(0, 30) : [],
      courses,
      assignedDepartments: req.body.assignedDepartments || [],
      createdBy: actorId(req.user)
    })
    res.status(201).json({ success: true, path })
  } catch (error) {
    sendError(res, error)
  }
}

exports.updateLearningPath = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid path ID" })
    const path = await LearningPath.findById(req.params.id)
    if (!path) return res.status(404).json({ success: false, message: "Learning path not found" })
    const fields = {}
    if (req.body.title !== undefined) {
      if (typeof req.body.title !== "string" || !req.body.title.trim() || req.body.title.trim().length > 160) {
        return res.status(400).json({ success: false, message: "Enter a valid path title" })
      }
      fields.title = req.body.title.trim()
    }
    if (req.body.description !== undefined) {
      if (typeof req.body.description !== "string" || req.body.description.length > 3000) {
        return res.status(400).json({ success: false, message: "Path description is too long" })
      }
      fields.description = req.body.description
    }
    if (req.body.courses !== undefined) {
      const courses = normalizePathCourses(req.body.courses)
      if (!courses || !courses.length) return res.status(400).json({ success: false, message: "Add valid courses in sequence" })
      const count = await LearningCourse.countDocuments({
        _id: { $in: courses.map((item) => item.course) },
        status: "Published"
      })
      if (count !== courses.length) return res.status(400).json({ success: false, message: "Learning paths can include published courses only" })
      fields.courses = courses
    }
    if (req.body.assignedDepartments !== undefined) {
      if (!(await validateDepartmentNames(req.body.assignedDepartments))) {
        return res.status(400).json({ success: false, message: "Choose existing departments" })
      }
      fields.assignedDepartments = req.body.assignedDepartments
    }
    if (req.body.skills !== undefined) {
      if (!Array.isArray(req.body.skills) || req.body.skills.length > 30 ||
          req.body.skills.some((skill) => typeof skill !== "string" || !skill.trim() || skill.length > 100)) {
        return res.status(400).json({ success: false, message: "Provide up to 30 valid path skills" })
      }
      fields.skills = req.body.skills
    }
    Object.assign(path, fields, { updatedBy: actorId(req.user) })
    await path.save()
    res.json({ success: true, path })
  } catch (error) {
    sendError(res, error)
  }
}

exports.archiveLearningPath = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid path ID" })
    const path = await LearningPath.findByIdAndUpdate(
      req.params.id,
      { active: false, updatedBy: actorId(req.user) },
      { returnDocument: "after", runValidators: true }
    )
    if (!path) return res.status(404).json({ success: false, message: "Learning path not found" })
    await LearningPathAssignment.updateMany(
      { path: path._id, active: true },
      { $set: { active: false }, $push: { history: { action: "Path archived", changedBy: actorId(req.user) } } }
    )
    res.json({ success: true, path })
  } catch (error) {
    sendError(res, error)
  }
}

exports.assignLearningPath = async (req, res) => {
  try {
    const path = await LearningPath.findById(req.params.id).populate("courses.course")
    if (!path || !path.active) return res.status(404).json({ success: false, message: "Active learning path not found" })
    const employeeIds = Array.isArray(req.body.employeeIds)
      ? [...new Set(req.body.employeeIds.map(String))]
      : []
    if (!employeeIds.length || employeeIds.length > 500 || !(await validateEmployeeIds(employeeIds))) {
      return res.status(400).json({ success: false, message: "Choose between 1 and 500 active employees" })
    }
    const deadline = req.body.deadline ? new Date(req.body.deadline) : null
    if (req.body.deadline && !Number.isFinite(deadline.getTime())) {
      return res.status(400).json({ success: false, message: "Choose a valid path deadline" })
    }
    let assignedCount = 0
    for (const employeeId of employeeIds) {
      const employee = await getAuthorizedEmployee(req, employeeId)
      if (!employee) return res.status(403).json({ success: false, message: "One or more employees are outside your authorized team" })
      const assignment = await LearningPathAssignment.findOneAndUpdate(
        { path: path._id, employee: employee._id },
        {
          $set: { assignedBy: actorId(req.user), deadline, active: true },
          $push: { history: { action: "Assigned", changedBy: actorId(req.user) } }
        },
        { returnDocument: "after", upsert: true, runValidators: true }
      )
      for (const pathCourse of path.courses) {
        const course = pathCourse.course
        if (!course || course.status !== "Published") continue
        const existing = await LearningEnrollment.findOne({
          course: course._id,
          employee: employee._id
        })
        if (!existing) {
          await LearningEnrollment.create({
            course: course._id,
            employee: employee._id,
            assignedBy: actorId(req.user),
            status: "Assigned",
            dueDate: deadline || course.completionDeadline,
            history: [{ status: "Assigned", changedBy: actorId(req.user), note: `Assigned through learning path ${path.title}` }]
          })
        }
      }
      if (assignment) assignedCount += 1
    }
    res.status(201).json({ success: true, assigned: assignedCount })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getRecommendations = async (req, res) => {
  try {
    const employeeId = req.user.role === "Employee"
      ? actorId(req.user)
      : req.query.employeeId || actorId(req.user)
    const employee = await getAuthorizedEmployee(req, String(employeeId))
    if (!employee) return res.status(403).json({ success: false, message: "Access denied" })
    const [profile, completedIds, courses, skillRecords, assignments] = await Promise.all([
      LearningProfile.findOne({ employee: employee._id }).lean(),
      getCompletedCourseIds(employee._id),
      LearningCourse.find({ status: "Published" }).select("_id title category difficulty skillsCovered assignedDepartments assignedEmployees prerequisites durationMinutes").lean(),
      PerformanceSkill.find({ employee: employee._id })
        .populate("competency", "name category")
        .select("assessedRating selfRating competency").lean(),
      LearningPathAssignment.find({ employee: employee._id, active: true }).distinct("path")
    ])
    const interests = new Set((profile?.interests || []).map((item) => item.toLowerCase()))
    const selectedSkills = new Set((profile?.selectedSkills || []).map((item) => item.toLowerCase()))
    const gaps = new Set(skillRecords
      .filter((item) => item.competency && Number(item.assessedRating ?? item.selfRating ?? 0) < 4)
      .map((item) => item.competency.name.toLowerCase()))
    const pathCourses = assignments.length
      ? await LearningPath.find({ _id: { $in: assignments } }).distinct("courses.course")
      : []
    const recommendations = []
    for (const course of courses) {
      if (completedIds.some((id) => String(id) === String(course._id)) ||
          !canAccessCourse(req.user.role === "Employee"
            ? req.user
            : { ...req.user.toObject(), department: employee.department, _id: employee._id }, course)) continue
      if (!canEnroll(course, completedIds)) continue
      const reasons = []
      const courseTerms = [course.title, course.category, ...(course.skillsCovered || [])]
        .map((item) => item.toLowerCase())
      if (courseTerms.some((term) => [...interests].some((interest) => term.includes(interest) || interest.includes(term)))) {
        reasons.push("Matches your selected learning interests")
      }
      if ((course.skillsCovered || []).some((skill) => selectedSkills.has(skill.toLowerCase()))) {
        reasons.push("Covers a skill you selected for development")
      }
      if ((course.skillsCovered || []).some((skill) => gaps.has(skill.toLowerCase()))) {
        reasons.push("Supports a skill development area recorded in Performance")
      }
      if (pathCourses.some((id) => String(id) === String(course._id))) {
        reasons.push("Included in one of your assigned learning paths")
      }
      if (!reasons.length && course.assignedDepartments?.includes(employee.department)) {
        reasons.push("Assigned for your department")
      }
      if (reasons.length) recommendations.push({ course, reasons })
    }
    recommendations.sort((a, b) => b.reasons.length - a.reasons.length)
    res.json({ success: true, recommendations: recommendations.slice(0, 12) })
  } catch (error) {
    sendError(res, error)
  }
}

exports.updateLearningProfile = async (req, res) => {
  try {
    const interests = req.body.interests
    const selectedSkills = req.body.selectedSkills
    const validList = (items) => Array.isArray(items) && items.length <= 30 &&
      items.every((item) => typeof item === "string" && item.trim() && item.length <= 100)
    if (!validList(interests) || !validList(selectedSkills)) {
      return res.status(400).json({ success: false, message: "Enter up to 30 interests and skills, each at most 100 characters" })
    }
    const profile = await LearningProfile.findOneAndUpdate(
      { employee: actorId(req.user) },
      {
        $set: {
          interests: [...new Set(interests.map((item) => item.trim()))],
          selectedSkills: [...new Set(selectedSkills.map((item) => item.trim()))]
        }
      },
      { returnDocument: "after", upsert: true, runValidators: true }
    )
    res.json({ success: true, profile })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getSkillsDevelopment = async (req, res) => {
  try {
    const employeeId = req.user.role === "Employee"
      ? actorId(req.user)
      : req.query.employeeId || actorId(req.user)
    const employee = await getAuthorizedEmployee(req, String(employeeId))
    if (!employee) return res.status(403).json({ success: false, message: "Access denied" })
    const [skills, completions] = await Promise.all([
      PerformanceSkill.find({ employee: employee._id })
        .populate("competency", "name category")
        .select("selfRating assessedRating assessedBy assessedAt competency").lean(),
      LearningEnrollment.find({ employee: employee._id, status: "Completed" })
        .populate("course", "title skillsCovered").select("course completedAt").sort({ completedAt: -1 }).lean()
    ])
    res.json({
      success: true,
      skills: skills.map((skill) => ({
        competency: skill.competency,
        selfRating: skill.selfRating,
        verifiedRating: skill.assessedRating,
        verifiedBy: skill.assessedBy,
        verifiedAt: skill.assessedAt
      })),
      developmentHistory: completions.map((item) => ({
        course: item.course?.title,
        skills: item.course?.skillsCovered || [],
        completedAt: item.completedAt
      }))
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.verifySkill = async (req, res) => {
  try {
    const employee = await getAuthorizedEmployee(req, String(req.body.employeeId || ""))
    if (!employee) return res.status(403).json({ success: false, message: "You cannot verify this employee's skills" })
    if (!isValidId(String(req.body.competencyId || "")) ||
        !Number.isInteger(Number(req.body.rating)) || Number(req.body.rating) < 1 ||
        Number(req.body.rating) > 5 || typeof req.body.notes !== "string" ||
        req.body.notes.length > 1000) {
      return res.status(400).json({ success: false, message: "Provide a competency, verified 1-5 rating, and notes" })
    }
    const competency = await PerformanceCompetency.findOne({
      _id: req.body.competencyId,
      active: true
    })
    if (!competency) return res.status(404).json({ success: false, message: "Active competency not found" })
    const skill = await PerformanceSkill.findOneAndUpdate(
      { employee: employee._id, competency: competency._id },
      {
        $set: {
          assessedRating: Number(req.body.rating),
          assessedBy: actorId(req.user),
          assessedAt: new Date(),
          notes: req.body.notes.trim()
        },
        $setOnInsert: { selfRating: null }
      },
      { returnDocument: "after", upsert: true, runValidators: true }
    ).populate("competency", "name category")
    res.json({ success: true, skill })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getSessions = async (req, res) => {
  try {
    const employeeIds = req.user.role === "Employee"
      ? [actorId(req.user)]
      : await getScopeIds(req.user)
    const departments = req.user.role === "Employee"
      ? [req.user.department]
      : await User.find({ _id: { $in: employeeIds } }).distinct("department")
    const filter = isAdminHr(req.user) ? {} : {
      $or: [
        { "participants.employee": { $in: employeeIds } },
        { departments: { $in: departments } },
        { departments: { $size: 0 } }
      ]
    }
    if (req.query.status && ["Scheduled", "Completed", "Cancelled"].includes(req.query.status)) {
      filter.status = req.query.status
    }
    if (req.query.from || req.query.to) {
      filter.startAt = {}
      if (req.query.from) {
        const from = new Date(req.query.from)
        if (!Number.isFinite(from.getTime())) return res.status(400).json({ success: false, message: "Invalid start date filter" })
        filter.startAt.$gte = from
      }
      if (req.query.to) {
        const to = new Date(req.query.to)
        if (!Number.isFinite(to.getTime())) return res.status(400).json({ success: false, message: "Invalid end date filter" })
        filter.startAt.$lte = to
      }
    }
    const sessions = await LearningSession.find(filter)
      .populate("instructor", "name employeeId designation")
      .populate("course", "courseId title")
      .sort({ startAt: 1 }).limit(300).lean()
    const output = sessions.map((session) => {
      session.participants = session.participants
        .filter((participant) => isAdminHr(req.user) ||
          String(participant.employee) === String(actorId(req.user)) ||
          employeeIds.some((id) => String(id) === String(participant.employee)))
      if (!isAdminHr(req.user) && !session.participants.some((participant) =>
        String(participant.employee) === String(actorId(req.user))
      )) {
        delete session.meetingLink
      }
      return session
    })
    res.json({ success: true, sessions: output, timezone: "Asia/Kolkata" })
  } catch (error) {
    sendError(res, error)
  }
}

function parseSessionInput(body, existing = {}) {
  const startAt = body.startAt !== undefined ? new Date(body.startAt) : existing.startAt
  const endAt = body.endAt !== undefined ? new Date(body.endAt) : existing.endAt
  if (!startAt || !endAt || !Number.isFinite(new Date(startAt).getTime()) ||
      !Number.isFinite(new Date(endAt).getTime()) || new Date(endAt) <= new Date(startAt)) {
    return { error: "Select a valid session start and end time" }
  }
  if (typeof (body.title ?? existing.title) !== "string" ||
      !(body.title ?? existing.title).trim() ||
      (body.title ?? existing.title).length > 180) {
    return { error: "Enter a valid training session title" }
  }
  const type = body.type ?? existing.type ?? "Internal Training"
  const format = body.format ?? existing.format ?? "Online"
  if (!["Live Training", "Workshop", "Webinar", "Internal Training", "External Training"].includes(type) ||
      !["Online", "Offline"].includes(format)) {
    return { error: "Choose a valid training type and format" }
  }
  const meetingLink = body.meetingLink ?? existing.meetingLink ?? ""
  if (format === "Online" && meetingLink) {
    try {
      if (new URL(meetingLink).protocol !== "https:") return { error: "Meeting links must use HTTPS" }
    } catch {
      return { error: "Enter a valid HTTPS meeting link" }
    }
  }
  if (format === "Offline" && !(body.location ?? existing.location ?? "").trim()) {
    return { error: "Add a location for an offline session" }
  }
  return {
    value: {
      title: (body.title ?? existing.title).trim(),
      description: body.description ?? existing.description ?? "",
      type,
      instructor: body.instructor ?? existing.instructor ?? null,
      instructorName: body.instructorName ?? existing.instructorName ?? "",
      course: body.courseId ?? existing.course ?? null,
      startAt,
      endAt,
      format,
      meetingLink,
      location: body.location ?? existing.location ?? "",
      capacity: body.capacity === undefined ? existing.capacity || 100 : Number(body.capacity),
      departments: body.departments ?? existing.departments ?? []
    }
  }
}

async function findConflictingSession(sessionData, excludingId) {
  const filter = {
    status: "Scheduled",
    startAt: { $lt: sessionData.endAt },
    endAt: { $gt: sessionData.startAt }
  }
  if (excludingId) filter._id = { $ne: excludingId }
  const overlapping = await LearningSession.find(filter).select("instructor participants startAt endAt").lean()
  if (sessionData.instructor && overlapping.some((item) =>
    String(item.instructor) === String(sessionData.instructor)
  )) return "The selected instructor has a scheduling conflict"
  const employeeIds = (sessionData.participants || []).map((item) => item.employee || item)
  const conflict = overlapping.some((session) =>
    session.participants.some((participant) =>
      employeeIds.some((id) => String(id) === String(participant.employee))
    )
  )
  return conflict ? "One or more participants have a scheduling conflict" : null
}

exports.createSession = async (req, res) => {
  try {
    const parsed = parseSessionInput(req.body)
    if (parsed.error) return res.status(400).json({ success: false, message: parsed.error })
    const data = parsed.value
    if (!Number.isInteger(data.capacity) || data.capacity < 1 || data.capacity > 10000) {
      return res.status(400).json({ success: false, message: "Session capacity must be between 1 and 10000" })
    }
    if (!Array.isArray(data.departments) ||
        !(await validateDepartmentNames(data.departments))) {
      return res.status(400).json({ success: false, message: "Choose existing departments" })
    }
    if (data.instructor && !isValidId(String(data.instructor))) {
      return res.status(400).json({ success: false, message: "Choose a valid instructor" })
    }
    if (data.instructor && !(await User.exists({ _id: data.instructor, isActive: true, isDeleted: { $ne: true } }))) {
      return res.status(400).json({ success: false, message: "Choose an active instructor" })
    }
    if (data.course && !isValidId(String(data.course))) {
      return res.status(400).json({ success: false, message: "Choose a valid course" })
    }
    if (data.course && !(await LearningCourse.exists({ _id: data.course }))) {
      return res.status(400).json({ success: false, message: "Choose an existing course" })
    }
    const participantIds = Array.isArray(req.body.employeeIds)
      ? [...new Set(req.body.employeeIds.map(String))]
      : []
    if (!(await validateEmployeeIds(participantIds))) {
      return res.status(400).json({ success: false, message: "Choose active training participants" })
    }
    for (const employeeId of participantIds) {
      if (!(await getAuthorizedEmployee(req, employeeId))) {
        return res.status(403).json({ success: false, message: "One or more participants are outside your authorized team" })
      }
    }
    data.participants = participantIds.map((employee) => ({ employee, status: "Registered" }))
    const conflict = await findConflictingSession(data)
    if (conflict) return res.status(409).json({ success: false, message: conflict })
    const session = await LearningSession.create({
      ...data,
      createdBy: actorId(req.user)
    })
    res.status(201).json({ success: true, session })
  } catch (error) {
    sendError(res, error)
  }
}

exports.updateSession = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid session ID" })
    const session = await LearningSession.findById(req.params.id)
    if (!session) return res.status(404).json({ success: false, message: "Session not found" })
    const parsed = parseSessionInput(req.body, session)
    if (parsed.error) return res.status(400).json({ success: false, message: parsed.error })
    if (req.body.status !== undefined &&
        !["Scheduled", "Completed", "Cancelled"].includes(req.body.status)) {
      return res.status(400).json({ success: false, message: "Invalid session status" })
    }
    const data = parsed.value
    if (!Number.isInteger(data.capacity) || data.capacity < session.participants.length || data.capacity > 10000) {
      return res.status(400).json({ success: false, message: "Capacity cannot be lower than current attendance" })
    }
    if (!(await validateDepartmentNames(data.departments))) {
      return res.status(400).json({ success: false, message: "Choose existing departments" })
    }
    if (data.instructor && !(await User.exists({ _id: data.instructor, isActive: true, isDeleted: { $ne: true } }))) {
      return res.status(400).json({ success: false, message: "Choose an active instructor" })
    }
    if (data.course && !(await LearningCourse.exists({ _id: data.course }))) {
      return res.status(400).json({ success: false, message: "Choose an existing course" })
    }
    const conflict = await findConflictingSession({
      ...data,
      participants: session.participants
    }, session._id)
    if (conflict) return res.status(409).json({ success: false, message: conflict })
    Object.assign(session, data)
    if (req.body.status) session.status = req.body.status
    await session.save()
    res.json({ success: true, session })
  } catch (error) {
    sendError(res, error)
  }
}

exports.rsvpSession = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid session ID" })
    const session = await LearningSession.findById(req.params.id)
    if (!session || session.status !== "Scheduled" || session.startAt <= new Date()) {
      return res.status(409).json({ success: false, message: "Session is not open for registration" })
    }
    if (session.departments.length && !session.departments.includes(req.user.department)) {
      return res.status(403).json({ success: false, message: "This session is not available to your department" })
    }
    const participant = session.participants.find((item) =>
      String(item.employee) === String(actorId(req.user))
    )
    if (participant) return res.json({ success: true, session, registered: true })
    if (session.participants.length >= session.capacity) {
      return res.status(409).json({ success: false, message: "Session capacity has been reached" })
    }
    const conflict = await findConflictingSession({
      startAt: session.startAt,
      endAt: session.endAt,
      instructor: null,
      participants: [{ employee: actorId(req.user) }]
    }, session._id)
    if (conflict) return res.status(409).json({ success: false, message: conflict })
    session.participants.push({ employee: actorId(req.user), status: "Registered" })
    await session.save()
    res.json({ success: true, session, registered: true })
  } catch (error) {
    sendError(res, error)
  }
}

exports.updateSessionAttendance = async (req, res) => {
  try {
    if (!isValidId(req.params.id) || !isValidId(String(req.body.employeeId || ""))) {
      return res.status(400).json({ success: false, message: "Invalid session or employee ID" })
    }
    const session = await LearningSession.findById(req.params.id)
    if (!session) return res.status(404).json({ success: false, message: "Session not found" })
    if (!["Registered", "Attended", "Absent", "Cancelled"].includes(req.body.status)) {
      return res.status(400).json({ success: false, message: "Invalid attendance status" })
    }
    const employee = await getAuthorizedEmployee(req, req.body.employeeId)
    if (!employee) return res.status(403).json({ success: false, message: "Employee is outside your authorized team" })
    const participant = session.participants.find((item) =>
      String(item.employee) === String(employee._id)
    )
    if (!participant) return res.status(404).json({ success: false, message: "Participant is not registered" })
    participant.status = req.body.status
    await session.save()
    res.json({ success: true, participant })
  } catch (error) {
    sendError(res, error)
  }
}

exports.submitSessionFeedback = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid session ID" })
    const session = await LearningSession.findById(req.params.id)
    const participant = session?.participants.find((item) =>
      String(item.employee) === String(actorId(req.user))
    )
    if (!session || session.status !== "Completed" || participant?.status !== "Attended") {
      return res.status(403).json({ success: false, message: "Only attendees of a completed session can submit feedback" })
    }
    const rating = Number(req.body.rating)
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 ||
        typeof req.body.comment !== "string" || req.body.comment.length > 2000) {
      return res.status(400).json({ success: false, message: "Provide a 1-5 rating and comment up to 2000 characters" })
    }
    participant.feedbackRating = rating
    participant.feedbackComment = req.body.comment.trim()
    await session.save()
    res.json({ success: true, feedback: { rating, submitted: true } })
  } catch (error) {
    sendError(res, error)
  }
}

exports.submitCourseFeedback = async (req, res) => {
  try {
    const course = await loadCourse(req.params.id)
    if (!course) return res.status(404).json({ success: false, message: "Course not found" })
    const enrollment = await LearningEnrollment.findOne({
      course: course._id,
      employee: actorId(req.user),
      status: "Completed"
    })
    if (!enrollment) return res.status(403).json({ success: false, message: "Complete the course before submitting feedback" })
    const validationError = validateCourseFeedback(req.body)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    let feedback = await LearningFeedback.findOne({
      course: course._id,
      employee: actorId(req.user)
    }).select("+employee")
    if (feedback && Date.now() - feedback.updatedAt.getTime() > 30 * 86400000) {
      return res.status(409).json({ success: false, message: "Course feedback can only be edited within 30 days" })
    }
    if (!feedback) {
      feedback = new LearningFeedback({
        course: course._id,
        employee: actorId(req.user)
      })
    }
    for (const field of ["courseRating", "instructorRating", "contentRating", "experienceRating"]) {
      feedback[field] = Number(req.body[field])
    }
    feedback.comment = req.body.comment.trim()
    feedback.suggestions = req.body.suggestions.trim()
    feedback.anonymous = Boolean(req.body.anonymous)
    await feedback.save()
    res.status(201).json({ success: true, feedback: { updatedAt: feedback.updatedAt } })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getCourseFeedback = async (req, res) => {
  try {
    const course = await loadCourse(req.params.id)
    if (!course) return res.status(404).json({ success: false, message: "Course not found" })
    if (!canAccessCourse(req.user, course)) return res.status(403).json({ success: false, message: "Access denied" })
    const [summary, count, distribution] = await Promise.all([
      LearningFeedback.aggregate([
        { $match: { course: course._id } },
        { $group: {
          _id: null,
          course: { $avg: "$courseRating" },
          instructor: { $avg: "$instructorRating" },
          content: { $avg: "$contentRating" },
          experience: { $avg: "$experienceRating" }
        } }
      ]),
      LearningFeedback.countDocuments({ course: course._id }),
      LearningFeedback.aggregate([
        { $match: { course: course._id } },
        { $group: { _id: "$courseRating", count: { $sum: 1 } } },
        { $sort: { _id: -1 } }
      ])
    ])
    const reviews = isAdminHr(req.user)
      ? await LearningFeedback.find({ course: course._id })
          .select("anonymous courseRating instructorRating contentRating experienceRating comment suggestions createdAt")
          .sort({ createdAt: -1 }).limit(100).lean()
      : []
    res.json({
      success: true,
      summary: summary[0] ? Object.fromEntries(
        Object.entries(summary[0]).filter(([key]) => key !== "_id")
          .map(([key, value]) => [key, Math.round(value * 10) / 10])
      ) : { course: 0, instructor: 0, content: 0, experience: 0 },
      count,
      distribution: distribution.map((item) => ({ rating: item._id, count: item.count })),
      reviews
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getCertificates = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    const ids = req.user.role === "Employee" ? [actorId(req.user)] : await getScopeIds(req.user)
    const filter = { employee: { $in: ids } }
    if (req.query.status && ["Active", "Expired", "Revoked"].includes(req.query.status)) {
      filter.status = req.query.status
    }
    const [certificates, total] = await Promise.all([
      LearningCertificate.find(filter).select("+verificationToken")
        .populate("employee", employeeFields)
        .populate("course", "courseId title")
        .sort({ completedAt: -1 }).skip(skip).limit(limit).lean(),
      LearningCertificate.countDocuments(filter)
    ])
    res.json({
      success: true,
      certificates: certificates.map((certificate) => {
        if (String(certificate.employee?._id || certificate.employee) !== String(actorId(req.user)) &&
            !isAdminHr(req.user)) {
          delete certificate.verificationToken
        }
        if (certificate.status === "Active" && certificate.expiresAt &&
            new Date(certificate.expiresAt) <= new Date()) {
          certificate.status = "Expired"
        }
        return certificate
      }),
      page,
      pages: Math.ceil(total / limit),
      total
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.renewCertificate = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid certificate ID" })
    const expiresAt = new Date(req.body.expiresAt)
    if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date()) {
      return res.status(400).json({ success: false, message: "Choose a future expiry date" })
    }
    const certificate = await LearningCertificate.findById(req.params.id)
    if (!certificate) return res.status(404).json({ success: false, message: "Certificate not found" })
    certificate.expiresAt = expiresAt
    certificate.status = "Active"
    certificate.history.push({
      action: "Renewed",
      changedBy: actorId(req.user),
      note: String(req.body.note || "").slice(0, 500)
    })
    await certificate.save()
    res.json({ success: true, certificate })
  } catch (error) {
    sendError(res, error)
  }
}

exports.revokeCertificate = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid certificate ID" })
    if (typeof req.body.reason !== "string" || !req.body.reason.trim() || req.body.reason.length > 500) {
      return res.status(400).json({ success: false, message: "Provide a revocation reason up to 500 characters" })
    }
    const certificate = await LearningCertificate.findById(req.params.id)
    if (!certificate) return res.status(404).json({ success: false, message: "Certificate not found" })
    certificate.status = "Revoked"
    certificate.history.push({
      action: "Revoked",
      changedBy: actorId(req.user),
      note: req.body.reason.trim()
    })
    await certificate.save()
    res.json({ success: true, certificate })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getTeamLearning = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    const ids = await getScopeIds(req.user)
    const filter = { _id: { $in: ids } }
    const search = escapedSearch(req.query.search)
    if (search) filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { employeeId: { $regex: search, $options: "i" } }
    ]
    if (req.query.department) {
      if (!isAdminHr(req.user) && req.query.department !== req.user.department) {
        return res.status(403).json({ success: false, message: "Department access denied" })
      }
      filter.department = String(req.query.department).slice(0, 80)
    }
    const [employees, total] = await Promise.all([
      User.find(filter).select("name employeeId department designation profilePhoto")
        .sort({ name: 1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter)
    ])
    const employeeIds = employees.map((employee) => employee._id)
    const enrollments = await LearningEnrollment.find({ employee: { $in: employeeIds } })
      .populate("course", "courseId title mandatory completionDeadline").lean()
    const byEmployee = new Map(employeeIds.map((id) => [String(id), []]))
    for (const enrollment of enrollments) {
      byEmployee.get(String(enrollment.employee))?.push(enrollment)
    }
    const team = employees.map((employee) => {
      const learning = byEmployee.get(String(employee._id)) || []
      return {
        employee,
        metrics: {
          assigned: learning.length,
          completed: learning.filter((item) => item.status === "Completed").length,
          overdue: learning.filter((item) => item.status === "Overdue").length,
          averageProgress: learning.length
            ? Math.round(learning.reduce((sum, item) => sum + item.progressPercentage, 0) / learning.length)
            : 0
        },
        courses: learning
      }
    })
    res.json({ success: true, team, page, pages: Math.ceil(total / limit), total })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getReports = async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query)
    let employeeIds = req.user.role === "Employee"
      ? [actorId(req.user)]
      : await getScopeIds(req.user)
    if (req.query.employeeId) {
      if (!isValidId(req.query.employeeId)) return res.status(400).json({ success: false, message: "Invalid employee ID" })
      const employee = await getAuthorizedEmployee(req, req.query.employeeId)
      if (!employee) return res.status(403).json({ success: false, message: "Employee is outside your authorized scope" })
      employeeIds = [employee._id]
    }
    if (req.query.department) {
      if (req.user.role === "Employee" ||
          (!isAdminHr(req.user) && req.query.department !== req.user.department)) {
        return res.status(403).json({ success: false, message: "Department report access denied" })
      }
      employeeIds = await User.find({
        _id: { $in: employeeIds },
        department: String(req.query.department).slice(0, 80),
        isActive: true,
        isDeleted: { $ne: true }
      }).distinct("_id")
    }
    const enrollmentFilter = { employee: { $in: employeeIds } }
    if (req.query.courseId) {
      if (!isValidId(req.query.courseId)) return res.status(400).json({ success: false, message: "Invalid course ID" })
      enrollmentFilter.course = req.query.courseId
    }
    if (req.query.from || req.query.to) {
      enrollmentFilter.createdAt = {}
      if (req.query.from) {
        const from = new Date(req.query.from)
        if (!Number.isFinite(from.getTime())) return res.status(400).json({ success: false, message: "Invalid report start date" })
        enrollmentFilter.createdAt.$gte = from
      }
      if (req.query.to) {
        const to = new Date(req.query.to)
        if (!Number.isFinite(to.getTime())) return res.status(400).json({ success: false, message: "Invalid report end date" })
        enrollmentFilter.createdAt.$lte = to
      }
    }
    const [enrollments, total, certificates, attempts, assignments, sessions, skills] = await Promise.all([
      LearningEnrollment.find(enrollmentFilter)
        .populate("employee", employeeFields)
        .populate("course", "courseId title category mandatory durationMinutes skillsCovered")
        .sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      LearningEnrollment.countDocuments(enrollmentFilter),
      LearningCertificate.find({ employee: { $in: employeeIds } })
        .populate("employee", employeeFields).populate("course", "courseId title")
        .select("-verificationToken").sort({ completedAt: -1 }).limit(2000).lean(),
      LearningQuizAttempt.find({ employee: { $in: employeeIds }, status: "Graded" })
        .populate("employee", employeeFields).populate("course", "courseId title")
        .select("employee course lesson attemptNumber score totalMarks percentage passed submittedAt")
        .sort({ submittedAt: -1 }).limit(2000).lean(),
      LearningAssignmentSubmission.find({ employee: { $in: employeeIds } })
        .populate("employee", employeeFields).populate("course", "courseId title")
        .select("employee course lesson status marks feedback gradedAt revisions.submittedAt")
        .sort({ updatedAt: -1 }).limit(2000).lean(),
      LearningSession.find({
        "participants.employee": { $in: employeeIds }
      }).select("title type startAt endAt participants").sort({ startAt: -1 }).limit(2000).lean(),
      PerformanceSkill.find({ employee: { $in: employeeIds } })
        .populate("employee", "name employeeId department")
        .populate("competency", "name category")
        .select("employee competency selfRating assessedRating assessedAt").lean()
    ])
    res.json({
      success: true,
      report: { enrollments, certificates, quizAttempts: attempts, assignments, sessions, skills },
      page,
      pages: Math.ceil(total / limit),
      total
    })
  } catch (error) {
    sendError(res, error)
  }
}

exports.getLearningProfile = async (req, res) => {
  try {
    const profile = await LearningProfile.findOne({ employee: actorId(req.user) }).lean()
    res.json({
      success: true,
      profile: profile || {
        interests: [],
        selectedSkills: [],
        bookmarks: []
      }
    })
  } catch (error) {
    sendError(res, error)
  }
}
