const crypto = require("crypto")
const mongoose = require("mongoose")
const JobOpening = require("../models/JobOpening")
const Candidate = require("../models/Candidate")
const Application = require("../models/RecruitmentApplication")
const Interview = require("../models/RecruitmentInterview")
const Offer = require("../models/RecruitmentOffer")
const Department = require("../models/Department")
const User = require("../models/User")
const Counter = require("../models/Counter")
const { createEmployeeAccount } = require("../services/employeeProvisioning")
const {
  pipelineStages,
  sources,
  isManagement,
  isAssignedManager,
  isOfferReportingManager,
  canAccessJob,
  validateJobInput,
  validateCandidateInput,
  isValidStatus,
  requiresFinalConfirmation,
  parseIndiaDate,
  sanitizeEmployeeApplication
} = require("../utils/recruitmentRules")

const candidateSelect = "candidateId name email phone location currentCompany experience education skills currentSalary expectedSalary noticePeriod linkedInUrl portfolioUrl photo resume.filename resume.contentType resume.size"
const jobPopulate = [
  { path: "department", select: "name" },
  { path: "hiringManager", select: "name employeeId department role" }
]

function fail(res, status, message) {
  return res.status(status).json({ success: false, message })
}

function isValidId(id) {
  return mongoose.isValidObjectId(id)
}

function pagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 10))
  return { page, limit, skip: (page - 1) * limit }
}

function safeSearch(value) {
  return String(value || "")
    .trim()
    .slice(0, 100)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function createId(prefix, bytes = 5) {
  return `${prefix}-${crypto.randomBytes(bytes).toString("hex").toUpperCase()}`
}

function validDate(value) {
  return typeof value === "string" && !Number.isNaN(new Date(value).getTime())
}

function validUrl(value) {
  if (!value) return true
  try {
    const url = new URL(value)
    return ["http:", "https:"].includes(url.protocol)
  } catch {
    return false
  }
}

async function getVisibleJobQuery(user) {
  if (isManagement(user)) return {}
  if (user.role === "Employee") {
    return {
      status: "Open",
      approvalStatus: "Approved",
      applicationDeadline: { $gte: new Date() }
    }
  }
  if (user.role === "Manager") {
    const department = await Department.findOne({
      name: user.department
    }).select("_id")
    if (!department) return { _id: null }
    return {
      department: department._id,
      $or: [
        { status: { $in: ["Open", "Pending Approval"] } },
        { hiringManager: user._id }
      ]
    }
  }
  return { _id: null }
}

async function loadApplication(id) {
  if (!isValidId(id)) return null
  return Application.findById(id)
    .populate({ path: "candidate", select: candidateSelect })
    .populate({ path: "job", populate: jobPopulate })
    .populate("assignedRecruiter", "name employeeId role")
    .populate("statusHistory.changedBy", "name role")
    .populate("comments.user", "name role profilePhoto")
    .lean()
}

async function canManageApplication(user, application) {
  if (!application) return false
  if (isManagement(user)) return true
  if (user.role === "Employee") {
    return application.candidate?.email === user.email
  }
  if (user.role !== "Manager") return false
  if (application.assignedRecruiter?._id?.toString() === user._id.toString()) return true
  if (application.job?.hiringManager?._id?.toString() === user._id.toString()) return true
  return Interview.exists({
    application: application._id,
    interviewers: user._id
  })
}

async function getApplicationFilter(user) {
  if (isManagement(user)) return {}
  if (user.role === "Employee") {
    const candidate = await Candidate.findOne({ email: user.email }).select("_id")
    return candidate ? { candidate: candidate._id } : { _id: null }
  }
  if (user.role === "Manager") {
    const [jobs, assigned, interviews] = await Promise.all([
      JobOpening.find({ hiringManager: user._id }).select("_id"),
      Application.find({ assignedRecruiter: user._id }).select("_id"),
      Interview.find({ interviewers: user._id }).select("application")
    ])
    const jobIds = jobs.map((job) => job._id)
    const applicationIds = [
      ...assigned.map((item) => item._id),
      ...interviews.map((item) => item.application)
    ]
    return {
      $or: [
        { job: { $in: jobIds } },
        { _id: { $in: applicationIds } }
      ]
    }
  }
  return { _id: null }
}

async function validateResume(file) {
  if (!file) return null
  const extension = file.originalname.toLowerCase().split(".").pop()
  const signature = file.buffer.subarray(0, 8)
  const isPdf = file.mimetype === "application/pdf" &&
    signature.subarray(0, 5).toString() === "%PDF-"
  const isDoc = file.mimetype === "application/msword" &&
    signature.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]))
  const isDocx = file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" &&
    signature.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))
  if (!(
    (extension === "pdf" && isPdf) ||
    (extension === "doc" && isDoc) ||
    (extension === "docx" && isDocx)
  )) {
    throw new Error("Resume file content does not match its file type")
  }
  return {
    filename: file.originalname.replace(/[^\w.-]/g, "_").slice(0, 150),
    contentType: file.mimetype,
    size: file.size,
    data: file.buffer
  }
}

function populateApplicationQuery(query) {
  return query
    .populate({ path: "candidate", select: candidateSelect })
    .populate({ path: "job", populate: jobPopulate })
    .populate("assignedRecruiter", "name employeeId")
}

async function getOverview(req, res) {
  try {
    if (!isManagement(req.user)) return fail(res, 403, "Recruitment analytics are restricted to Admin and HR")
    const now = new Date()
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)
    const [totalJobs, activeJobs, totalCandidates, funnel, monthly, hiringHistory, departments, sourcesData, interviewStatuses, hires] =
      await Promise.all([
        JobOpening.countDocuments({ status: { $ne: "Archived" } }),
        JobOpening.countDocuments({ status: "Open" }),
        Candidate.countDocuments(),
        Application.aggregate([
          { $group: { _id: "$status", count: { $sum: 1 } } }
        ]),
        Application.aggregate([
          { $match: { applicationDate: { $gte: sixMonthsAgo } } },
          {
            $group: {
              _id: {
                year: { $year: { date: "$applicationDate", timezone: "Asia/Kolkata" } },
                month: { $month: { date: "$applicationDate", timezone: "Asia/Kolkata" } }
              },
              applications: { $sum: 1 }
            }
          },
          { $sort: { "_id.year": 1, "_id.month": 1 } }
        ]),
        Application.aggregate([
          { $unwind: "$statusHistory" },
          { $match: { "statusHistory.status": "Hired", "statusHistory.changedAt": { $gte: sixMonthsAgo } } },
          {
            $group: {
              _id: {
                year: { $year: { date: "$statusHistory.changedAt", timezone: "Asia/Kolkata" } },
                month: { $month: { date: "$statusHistory.changedAt", timezone: "Asia/Kolkata" } }
              },
              hired: { $sum: 1 }
            }
          }
        ]),
        JobOpening.aggregate([
          { $match: { status: { $ne: "Archived" } } },
          { $lookup: { from: "departments", localField: "department", foreignField: "_id", as: "department" } },
          { $unwind: { path: "$department", preserveNullAndEmptyArrays: true } },
          { $group: { _id: "$department.name", openings: { $sum: 1 } } },
          { $sort: { openings: -1 } }
        ]),
        Application.aggregate([{ $group: { _id: "$source", count: { $sum: 1 } } }]),
        Interview.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        Application.find({ status: "Hired" }).select("applicationDate statusHistory").lean()
      ])
    const counts = Object.fromEntries(funnel.map((item) => [item._id, item.count]))
    const averageHiringDays = hires.length
      ? Math.round(hires.reduce((sum, item) => {
        const hiredAt = [...item.statusHistory].reverse().find((entry) => entry.status === "Hired")?.changedAt
        return sum + Math.max(0, ((hiredAt || item.applicationDate) - item.applicationDate) / 86400000)
      }, 0) / hires.length)
      : 0
    const monthlyHiring = Array.from({ length: 6 }, (_, index) => {
      const month = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
      const data = monthly.find((item) =>
        item._id.year === month.getFullYear() &&
        item._id.month === month.getMonth() + 1
      )
      return {
        month: month.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
        applications: data?.applications || 0,
        hired: hiringHistory.find((item) =>
          item._id.year === month.getFullYear() &&
          item._id.month === month.getMonth() + 1
        )?.hired || 0
      }
    })
    const interviewsScheduled = await Interview.countDocuments({
      status: "Scheduled",
      startsAt: { $gte: now }
    })
    const offersReleased = await Offer.countDocuments({
      status: { $in: ["Pending Approval", "Approved", "Accepted"] }
    })
    const hiredCandidates = counts.Hired || 0
    const totalApplications = Object.values(counts).reduce((sum, count) => sum + count, 0)
    return res.json({
      success: true,
      stats: {
        totalJobOpenings: totalJobs,
        activeJobOpenings: activeJobs,
        totalCandidates,
        shortlistedCandidates: counts.Shortlisted || 0,
        interviewsScheduled,
        offersReleased,
        hiredCandidates,
        rejectedCandidates: counts.Rejected || 0,
        averageHiringTimeDays: averageHiringDays,
        conversionRate: totalApplications
          ? Number(((hiredCandidates / totalApplications) * 100).toFixed(1))
          : 0
      },
      funnel: pipelineStages.map((stage) => ({ stage, candidates: counts[stage] || 0 })),
      monthlyHiring,
      departments: departments.map((item) => ({
        department: item._id || "Unassigned",
        openings: item.openings
      })),
      candidateSources: sources.map((source) => ({
        source,
        candidates: sourcesData.find((item) => item._id === source)?.count || 0
      })),
      interviewStatuses: ["Scheduled", "Completed", "Cancelled"].map((status) => ({
        status,
        interviews: interviewStatuses.find((item) => item._id === status)?.count || 0
      }))
    })
  } catch (error) {
    console.error("Recruitment overview error:", error.name)
    return fail(res, 500, "Unable to load recruitment analytics")
  }
}

async function getJobs(req, res) {
  try {
    const { page, limit, skip } = pagination(req.query)
    const filter = await getVisibleJobQuery(req.user)
    if (req.query.status && req.user.role !== "Employee") filter.status = req.query.status
    if (isManagement(req.user) && req.query.department && isValidId(req.query.department)) {
      filter.department = req.query.department
    }
    if (req.query.manager && isManagement(req.user) && isValidId(req.query.manager)) {
      filter.hiringManager = req.query.manager
    }
    const search = safeSearch(req.query.search)
    if (search) {
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ title: { $regex: search, $options: "i" } }, { jobId: { $regex: search, $options: "i" } }] }
      ]
    }
    const sortFields = ["title", "createdAt", "applicationDeadline", "status"]
    const sort = sortFields.includes(req.query.sort) ? req.query.sort : "createdAt"
    const direction = req.query.order === "asc" ? 1 : -1
    const [jobs, total] = await Promise.all([
      JobOpening.find(filter).populate(jobPopulate)
        .sort({ [sort]: direction, _id: 1 }).skip(skip).limit(limit).lean(),
      JobOpening.countDocuments(filter)
    ])
    return res.json({ success: true, jobs, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error("Recruitment jobs error:", error.name)
    return fail(res, 500, "Unable to load job openings")
  }
}

async function getJob(req, res) {
  try {
    const job = await JobOpening.findById(req.params.id).populate(jobPopulate).lean()
    if (!job) return fail(res, 404, "Job opening not found")
    if (!canAccessJob(req.user, job)) return fail(res, 403, "You cannot access this job opening")
    return res.json({ success: true, job })
  } catch (error) {
    return fail(res, 400, "Unable to load job opening")
  }
}

async function createJob(req, res) {
  try {
    const invalid = validateJobInput(req.body)
    if (invalid) return fail(res, 400, invalid)
    if (!isValidId(req.body.department) || !isValidId(req.body.hiringManager)) {
      return fail(res, 400, "Select a valid department and hiring manager")
    }
    const [department, manager] = await Promise.all([
      Department.findById(req.body.department),
      User.findOne({
        _id: req.body.hiringManager,
        role: "Manager",
        isActive: true,
        isDeleted: { $ne: true }
      })
    ])
    if (!department) return fail(res, 400, "Select a valid department")
    if (!manager || manager.department !== department.name) {
      return fail(res, 400, "Select an active hiring manager in this department")
    }
    const deadline = parseIndiaDate(req.body.applicationDeadline, true)
    if (deadline < new Date()) return fail(res, 400, "Application deadline must be in the future")
    const counter = await Counter.findOneAndUpdate(
      { _id: "jobOpeningId" },
      { $inc: { sequence: 1 } },
      { returnDocument: "after", upsert: true }
    )
    const job = await JobOpening.create({
      ...jobPayload(req.body),
      jobId: `VN-JOB-${String(counter.sequence).padStart(4, "0")}`,
      department: department._id,
      hiringManager: manager._id,
      createdBy: req.user._id,
      status: "Draft",
      managerApproval: "Pending",
      approvalStatus: "Pending"
    })
    return res.status(201).json({ success: true, message: "Job opening created", job })
  } catch (error) {
    console.error("Create job error:", error.name)
    if (error.code === 11000) return fail(res, 409, "Job ID already exists; retry the request")
    return fail(res, 500, "Unable to create job opening")
  }
}

function jobPayload(body) {
  return {
    title: body.title.trim(),
    description: body.description.trim(),
    requiredSkills: [...new Set(body.requiredSkills.map((skill) => skill.trim()).filter(Boolean))].slice(0, 40),
    minimumExperience: Number(body.minimumExperience),
    maximumExperience: Number(body.maximumExperience),
    minimumSalary: Number(body.minimumSalary || 0),
    maximumSalary: Number(body.maximumSalary || 0),
    location: body.location.trim(),
    workplace: body.workplace,
    employmentType: body.employmentType,
    vacancies: Number(body.vacancies),
    applicationDeadline: parseIndiaDate(body.applicationDeadline, true)
  }
}

async function updateJob(req, res) {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid job ID")
    const invalid = validateJobInput(req.body)
    if (invalid) return fail(res, 400, invalid)
    if (parseIndiaDate(req.body.applicationDeadline, true) < new Date()) {
      return fail(res, 400, "Application deadline must be in the future")
    }
    const job = await JobOpening.findById(req.params.id)
    if (!job) return fail(res, 404, "Job opening not found")
    if (["Archived", "Closed"].includes(job.status)) {
      return fail(res, 409, "Reopen the job before editing it")
    }
    const [department, manager] = await Promise.all([
      Department.findById(req.body.department),
      User.findOne({
        _id: req.body.hiringManager,
        role: "Manager",
        isActive: true,
        isDeleted: { $ne: true }
      })
    ])
    if (!department || !manager || manager.department !== department.name) {
      return fail(res, 400, "Select a valid department and hiring manager")
    }
    Object.assign(job, jobPayload(req.body), {
      department: department._id,
      hiringManager: manager._id,
      status: "Draft",
      approvalStatus: "Pending",
      managerApproval: "Pending",
      approvedBy: null,
      approvedAt: null,
      managerApprovedBy: null,
      managerApprovedAt: null
    })
    await job.save()
    return res.json({ success: true, message: "Job opening updated", job })
  } catch (error) {
    console.error("Update job error:", error.name)
    return fail(res, 400, "Unable to update job opening")
  }
}

async function submitJob(req, res) {
  try {
    const job = await JobOpening.findById(req.params.id).populate(jobPopulate)
    if (!job) return fail(res, 404, "Job opening not found")
    if (!["Draft", "Closed"].includes(job.status)) return fail(res, 409, "This job cannot be submitted for approval")
    if (new Date(job.applicationDeadline) < new Date()) return fail(res, 400, "Application deadline has passed")
    job.status = "Pending Approval"
    job.approvalStatus = "Pending"
    job.managerApproval = "Pending"
    job.managerApprovedBy = null
    job.managerApprovedAt = null
    await job.save()
    return res.json({ success: true, message: "Job submitted for approval", job })
  } catch (error) {
    return fail(res, 400, "Unable to submit job for approval")
  }
}

async function managerJobDecision(req, res) {
  try {
    const { decision, comment = "" } = req.body
    if (!["Approved", "Rejected"].includes(decision)) return fail(res, 400, "Select an approval decision")
    const job = await JobOpening.findById(req.params.id).populate(jobPopulate)
    if (!job) return fail(res, 404, "Job opening not found")
    if (!isAssignedManager(req.user, job)) return fail(res, 403, "Only the assigned hiring manager can review this requisition")
    if (job.status !== "Pending Approval" || job.managerApproval !== "Pending") {
      return fail(res, 409, "This requisition is no longer awaiting manager approval")
    }
    job.managerApproval = decision
    job.managerApprovedBy = req.user._id
    job.managerApprovedAt = new Date()
    if (decision === "Rejected") {
      job.approvalStatus = "Rejected"
      job.approvalComment = String(comment).trim().slice(0, 500)
      job.status = "Draft"
    }
    await job.save()
    return res.json({ success: true, message: `Requisition ${decision.toLowerCase()}`, job })
  } catch (error) {
    return fail(res, 400, "Unable to record manager decision")
  }
}

async function approveJob(req, res) {
  try {
    const { decision, comment = "" } = req.body
    if (!["Approved", "Rejected"].includes(decision)) return fail(res, 400, "Select an approval decision")
    const job = await JobOpening.findById(req.params.id)
    if (!job) return fail(res, 404, "Job opening not found")
    if (job.status !== "Pending Approval" || job.approvalStatus !== "Pending") {
      return fail(res, 409, "This requisition is no longer awaiting approval")
    }
    if (job.managerApproval !== "Approved") {
      return fail(res, 409, "Hiring manager approval is required first")
    }
    job.approvalStatus = decision
    job.approvedBy = req.user._id
    job.approvedAt = new Date()
    job.approvalComment = String(comment).trim().slice(0, 500)
    job.status = decision === "Approved" ? "Open" : "Draft"
    await job.save()
    return res.json({ success: true, message: `Job ${decision.toLowerCase()}`, job })
  } catch (error) {
    return fail(res, 400, "Unable to approve job requisition")
  }
}

async function changeJobState(req, res) {
  try {
    const { action } = req.body
    if (!["Open", "Close", "Archive"].includes(action)) return fail(res, 400, "Invalid job action")
    const job = await JobOpening.findById(req.params.id)
    if (!job) return fail(res, 404, "Job opening not found")
    if (action === "Open") {
      if (job.approvalStatus !== "Approved") return fail(res, 409, "Only approved jobs can be opened")
      if (job.applicationDeadline < new Date()) return fail(res, 409, "The application deadline has passed")
      job.status = "Open"
    } else if (action === "Close") {
      if (job.status === "Archived") return fail(res, 409, "Archived jobs cannot be closed")
      job.status = "Closed"
    } else {
      job.status = "Archived"
      job.archivedAt = new Date()
    }
    await job.save()
    const messages = { Open: "Job opened", Close: "Job closed", Archive: "Job archived" }
    return res.json({ success: true, message: messages[action], job })
  } catch (error) {
    return fail(res, 400, "Unable to update job status")
  }
}

async function getDepartments(req, res) {
  try {
    const departments = await Department.find().select("name").sort({ name: 1 }).lean()
    return res.json({ success: true, departments })
  } catch (error) {
    return fail(res, 500, "Unable to load departments")
  }
}

async function getManagers(req, res) {
  try {
    const filter = {
      role: "Manager",
      isActive: true,
      isDeleted: { $ne: true }
    }
    if (req.user.role === "Manager") filter._id = req.user._id
    const managers = await User.find(filter)
      .select("name employeeId department")
      .sort({ name: 1 })
      .lean()
    return res.json({ success: true, managers })
  } catch (error) {
    return fail(res, 500, "Unable to load hiring managers")
  }
}

async function addCandidate(req, res) {
  try {
    const invalid = validateCandidateInput(req.body)
    if (invalid) return fail(res, 400, invalid)
    if (!isValidId(req.body.job)) return fail(res, 400, "Select a valid job opening")
    const job = await JobOpening.findById(req.body.job)
    if (!job || job.status !== "Open" || job.approvalStatus !== "Approved" ||
      job.applicationDeadline < new Date()) {
      return fail(res, 400, "Select an approved open job")
    }
    if (req.body.source && !sources.includes(req.body.source)) {
      return fail(res, 400, "Select a valid candidate source")
    }
    const source = req.body.source || "Other"
    if (!validUrl(req.body.linkedInUrl) || !validUrl(req.body.portfolioUrl)) {
      return fail(res, 400, "LinkedIn and portfolio links must be valid HTTP(S) URLs")
    }
    let resume
    try {
      resume = await validateResume(req.file)
    } catch (error) {
      return fail(res, 400, error.message)
    }
    const email = req.body.email.trim().toLowerCase()
    let candidate = await Candidate.findOne({ email })
    if (candidate && await Application.exists({ candidate: candidate._id, job: job._id })) {
      return fail(res, 409, "This candidate has already applied for this job")
    }
    if (!candidate) {
      const count = await Counter.findOneAndUpdate(
        { _id: "candidateId" },
        { $inc: { sequence: 1 } },
        { returnDocument: "after", upsert: true }
      )
      candidate = await Candidate.create({
        candidateId: `VN-CAN-${String(count.sequence).padStart(5, "0")}`,
        name: req.body.name.trim(),
        email,
        phone: req.body.phone.trim(),
        location: String(req.body.location || "").trim(),
        currentCompany: String(req.body.currentCompany || "").trim(),
        experience: Number(req.body.experience || 0),
        education: String(req.body.education || "").trim(),
        skills: normalizeSkills(req.body.skills),
        currentSalary: Number(req.body.currentSalary || 0),
        expectedSalary: Number(req.body.expectedSalary || 0),
        noticePeriod: String(req.body.noticePeriod || "").trim(),
        linkedInUrl: req.body.linkedInUrl || "",
        portfolioUrl: req.body.portfolioUrl || "",
        resume: resume || undefined,
        createdBy: req.user._id
      })
    } else if (resume) {
      candidate.resume = resume
    }
    if (candidate.isNew === false) {
      candidate.name = req.body.name.trim()
      candidate.phone = req.body.phone.trim()
      candidate.location = String(req.body.location || "").trim()
      candidate.currentCompany = String(req.body.currentCompany || "").trim()
      candidate.experience = Number(req.body.experience || 0)
      candidate.education = String(req.body.education || "").trim()
      candidate.skills = normalizeSkills(req.body.skills)
      candidate.currentSalary = Number(req.body.currentSalary || 0)
      candidate.expectedSalary = Number(req.body.expectedSalary || 0)
      candidate.noticePeriod = String(req.body.noticePeriod || "").trim()
      candidate.linkedInUrl = req.body.linkedInUrl || ""
      candidate.portfolioUrl = req.body.portfolioUrl || ""
      if (resume) candidate.resume = resume
      await candidate.save()
    }
    const application = await Application.create({
      candidate: candidate._id,
      job: job._id,
      source,
      notes: String(req.body.notes || "").trim().slice(0, 5000),
      assignedRecruiter: req.user._id,
      statusHistory: [{ status: "Applied", changedBy: req.user._id }]
    })
    const candidateResponse = candidate.toObject()
    if (candidateResponse.resume) delete candidateResponse.resume.data
    return res.status(201).json({
      success: true,
      message: "Candidate added to the recruitment pipeline",
      candidate: candidateResponse,
      application
    })
  } catch (error) {
    console.error("Add candidate error:", error.name)
    if (error.code === 11000) return fail(res, 409, "Candidate or application already exists")
    if (error.name === "ValidationError") return fail(res, 400, "Invalid candidate details")
    return fail(res, 500, "Unable to add candidate")
  }
}

function normalizeSkills(value) {
  const skills = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : []
  return [...new Set(skills.map((skill) => String(skill).trim()).filter(Boolean))].slice(0, 50)
}

async function updateCandidate(req, res) {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid candidate ID")
    const invalid = validateCandidateInput(req.body)
    if (invalid) return fail(res, 400, invalid)
    if (!validUrl(req.body.linkedInUrl) || !validUrl(req.body.portfolioUrl)) {
      return fail(res, 400, "LinkedIn and portfolio links must be valid HTTP(S) URLs")
    }
    const candidate = await Candidate.findById(req.params.id)
    if (!candidate) return fail(res, 404, "Candidate not found")
    let resume
    try {
      resume = await validateResume(req.file)
    } catch (error) {
      return fail(res, 400, error.message)
    }
    Object.assign(candidate, {
      name: req.body.name.trim(),
      email: req.body.email.trim().toLowerCase(),
      phone: req.body.phone.trim(),
      location: String(req.body.location || "").trim(),
      currentCompany: String(req.body.currentCompany || "").trim(),
      experience: Number(req.body.experience || 0),
      education: String(req.body.education || "").trim(),
      skills: normalizeSkills(req.body.skills),
      currentSalary: Number(req.body.currentSalary || 0),
      expectedSalary: Number(req.body.expectedSalary || 0),
      noticePeriod: String(req.body.noticePeriod || "").trim(),
      linkedInUrl: req.body.linkedInUrl || "",
      portfolioUrl: req.body.portfolioUrl || ""
    })
    if (resume) candidate.resume = resume
    await candidate.save()
    return res.json({ success: true, message: "Candidate profile updated", candidate })
  } catch (error) {
    if (error.code === 11000) return fail(res, 409, "Another candidate already uses this email")
    return fail(res, 400, "Unable to update candidate")
  }
}

async function uploadCandidatePhoto(req, res) {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid candidate ID")
    if (!req.file || !["image/jpeg", "image/png", "image/webp"].includes(req.file.mimetype)) {
      return fail(res, 400, "Select a JPG, PNG, or WEBP photo")
    }
    const signature = req.file.buffer.subarray(0, 12)
    const valid = (
      req.file.mimetype === "image/jpeg" && signature[0] === 0xff && signature[1] === 0xd8 ||
      req.file.mimetype === "image/png" && signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      req.file.mimetype === "image/webp" && signature.subarray(0, 4).toString() === "RIFF" && signature.subarray(8, 12).toString() === "WEBP"
    )
    if (!valid) return fail(res, 400, "Photo content does not match its file type")
    const candidate = await Candidate.findByIdAndUpdate(
      req.params.id,
      { $set: { photo: `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}` } },
      { returnDocument: "after" }
    ).select(candidateSelect)
    if (!candidate) return fail(res, 404, "Candidate not found")
    return res.json({ success: true, candidate })
  } catch (error) {
    return fail(res, 400, "Unable to save candidate photo")
  }
}

async function getCandidates(req, res) {
  try {
    const { page, limit, skip } = pagination(req.query)
    const filter = await getApplicationFilter(req.user)
    if (req.query.status && isValidStatus(req.query.status)) filter.status = req.query.status
    if (req.query.job && isValidId(req.query.job)) filter.job = req.query.job
    if (req.query.source && sources.includes(req.query.source)) filter.source = req.query.source
    const search = safeSearch(req.query.search)
    if (search) {
      const matches = await Candidate.find({
        $or: [
          { name: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
          { candidateId: { $regex: search, $options: "i" } },
          { skills: { $regex: search, $options: "i" } }
        ]
      }).select("_id")
      const candidateSearch = { candidate: { $in: matches.map((candidate) => candidate._id) } }
      if (filter.candidate) {
        filter.$and = [
          ...(filter.$and || []),
          { candidate: filter.candidate },
          candidateSearch
        ]
        delete filter.candidate
      } else {
        filter.candidate = candidateSearch.candidate
      }
    }
    const sortFields = ["applicationDate", "status", "createdAt"]
    const sort = sortFields.includes(req.query.sort) ? req.query.sort : "applicationDate"
    const direction = req.query.order === "asc" ? 1 : -1
    const [applications, total] = await Promise.all([
      populateApplicationQuery(Application.find(filter))
        .sort({ [sort]: direction, _id: 1 }).skip(skip).limit(limit).lean(),
      Application.countDocuments(filter)
    ])
    const nextInterviews = applications.length
      ? await Interview.find({
        application: { $in: applications.map((application) => application._id) },
        status: "Scheduled",
        startsAt: { $gte: new Date() }
      }).select("application startsAt").sort({ startsAt: 1 }).lean()
      : []
    const interviewByApplication = new Map()
    nextInterviews.forEach((interview) => {
      if (!interviewByApplication.has(interview.application.toString())) {
        interviewByApplication.set(interview.application.toString(), interview.startsAt)
      }
    })
    const applicationsWithInterview = applications.map((application) => ({
      ...application,
      nextInterview: interviewByApplication.get(application._id.toString()) || null
    }))
    const visibleApplications = req.user.role === "Employee"
      ? applicationsWithInterview.map(sanitizeEmployeeApplication)
      : applicationsWithInterview
    return res.json({ success: true, applications: visibleApplications, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error("Candidate list error:", error.name)
    return fail(res, 500, "Unable to load candidates")
  }
}

async function getCandidate(req, res) {
  try {
    const application = await loadApplication(req.params.id)
    if (!application) return fail(res, 404, "Candidate application not found")
    if (!await canManageApplication(req.user, application)) return fail(res, 403, "You cannot access this candidate")
    const interviews = await Interview.find({ application: application._id })
      .populate("interviewers", "name employeeId role")
      .sort({ startsAt: -1 })
      .lean()
    const offer = await Offer.findOne({ application: application._id })
      .populate("department", "name")
      .populate("reportingManager", "name employeeId")
      .lean()
    if (req.user.role === "Employee") {
      return res.json({
        success: true,
        application: sanitizeEmployeeApplication(application),
        interviews: [],
        offer: null
      })
    }
    return res.json({ success: true, application, interviews, offer })
  } catch (error) {
    return fail(res, 400, "Unable to load candidate details")
  }
}

async function updateApplicationStatus(req, res) {
  try {
    const { status, note = "", rejectionReason = "", confirmFinal } = req.body
    if (!isValidStatus(status)) return fail(res, 400, "Invalid candidate status")
    const application = await Application.findById(req.params.id)
      .populate({ path: "job", populate: jobPopulate })
    if (!application) return fail(res, 404, "Candidate application not found")
    if (["Hired", "Rejected"].includes(application.status) && status !== application.status) {
      return fail(res, 409, "Finalized applications cannot be changed")
    }
    if (req.user.role === "Manager") {
      if (!isAssignedManager(req.user, application.job) &&
        application.assignedRecruiter?.toString() !== req.user._id.toString()) {
        return fail(res, 403, "Only the assigned hiring manager may change this candidate's status")
      }
      if (["Hired", "Rejected", "Offer Released"].includes(status)) {
        return fail(res, 403, "This status requires HR or Admin approval")
      }
    } else if (!isManagement(req.user)) {
      return fail(res, 403, "You cannot change candidate status")
    }
    if (requiresFinalConfirmation(status) && confirmFinal !== true) {
      return fail(res, 400, "Explicit confirmation is required for a final decision")
    }
    if (status === "Hired") {
      const acceptedOffer = await Offer.exists({
        application: application._id,
        status: "Accepted"
      })
      if (!acceptedOffer) return fail(res, 409, "An accepted offer is required before hiring")
    }
    if (status === "Offer Released" && !await Offer.exists({
      application: application._id,
      status: { $in: ["Approved", "Accepted"] }
    })) {
      return fail(res, 409, "An approved offer is required before moving this candidate")
    }
    if (status === "Rejected" && (typeof rejectionReason !== "string" || !rejectionReason.trim())) {
      return fail(res, 400, "Provide a rejection reason")
    }
    application.status = status
    application.rejectionReason = status === "Rejected" ? rejectionReason.trim().slice(0, 1000) : ""
    application.statusHistory.push({
      status,
      changedBy: req.user._id,
      note: String(note || rejectionReason).trim().slice(0, 1000)
    })
    await application.save()
    return res.json({ success: true, message: `Candidate moved to ${status}`, application })
  } catch (error) {
    return fail(res, 400, "Unable to update candidate status")
  }
}

async function updateApplicationNotes(req, res) {
  try {
    if (typeof req.body.notes !== "string" || req.body.notes.length > 5000) {
      return fail(res, 400, "Candidate notes must be 5,000 characters or fewer")
    }
    const application = await Application.findById(req.params.id)
      .populate({ path: "job", populate: jobPopulate })
    if (!application) return fail(res, 404, "Application not found")
    if (!isManagement(req.user)) return fail(res, 403, "Only HR or Admin can edit candidate notes")
    application.notes = req.body.notes.trim()
    await application.save()
    return res.json({ success: true, message: "Candidate notes saved" })
  } catch (error) {
    return fail(res, 400, "Unable to save candidate notes")
  }
}

async function addApplicationComment(req, res) {
  try {
    const message = req.body.message
    if (typeof message !== "string" || !message.trim() || message.trim().length > 2000) {
      return fail(res, 400, "Enter a valid comment")
    }
    const application = await loadApplication(req.params.id)
    if (!application) return fail(res, 404, "Application not found")
    if (!await canManageApplication(req.user, application) || req.user.role === "Employee") {
      return fail(res, 403, "You cannot comment on this candidate")
    }
    const updated = await Application.findByIdAndUpdate(
      application._id,
      { $push: { comments: { user: req.user._id, message: message.trim() } } },
      { returnDocument: "after" }
    ).populate("comments.user", "name role profilePhoto")
    return res.status(201).json({ success: true, comments: updated.comments })
  } catch (error) {
    return fail(res, 400, "Unable to add comment")
  }
}

async function downloadResume(req, res) {
  try {
    const application = await Application.findById(req.params.id)
      .populate("candidate", "email resume.filename resume.contentType resume.size")
      .populate({ path: "job", populate: jobPopulate })
      .lean()
    if (!application) return fail(res, 404, "Application not found")
    if (!await canManageApplication(req.user, application)) return fail(res, 403, "You cannot download this resume")
    const candidate = await Candidate.findById(application.candidate._id).select("+resume.data resume.filename resume.contentType")
    if (!candidate?.resume?.data) return fail(res, 404, "Resume is not available")
    res.set("Content-Type", candidate.resume.contentType)
    res.set("Content-Disposition", `attachment; filename="${candidate.resume.filename.replace(/["\\]/g, "_")}"`)
    res.set("Cache-Control", "private, no-store")
    return res.send(candidate.resume.data)
  } catch (error) {
    return fail(res, 400, "Unable to download resume")
  }
}

async function getInterviewerList(req, res) {
  try {
    const filter = {
      isActive: true,
      isDeleted: { $ne: true },
      role: { $in: ["Admin", "HR", "Manager"] }
    }
    if (req.user.role === "Manager") filter._id = req.user._id
    const interviewers = await User.find(filter)
      .select("name employeeId role department")
      .sort({ name: 1 })
      .lean()
    return res.json({ success: true, interviewers })
  } catch (error) {
    return fail(res, 500, "Unable to load interviewers")
  }
}

async function scheduleInterview(req, res) {
  try {
    const {
      applicationId,
      startsAt,
      durationMinutes,
      interviewers,
      round,
      mode,
      meetingLink = "",
      location = "",
      notes = ""
    } = req.body
    if (!isValidId(applicationId)) return fail(res, 400, "Select a valid candidate")
    const start = new Date(startsAt)
    const duration = Number(durationMinutes)
    if (Number.isNaN(start.getTime()) || start <= new Date() ||
      !Number.isInteger(duration) || duration < 15 || duration > 480) {
      return fail(res, 400, "Select a future interview time and valid duration")
    }
    if (!Array.isArray(interviewers) || !interviewers.length ||
      interviewers.some((id) => !isValidId(id))) {
      return fail(res, 400, "Select at least one interviewer")
    }
    if (!["Technical Round", "HR Round", "Managerial Round"].includes(round) ||
      !["Online", "Offline"].includes(mode)) {
      return fail(res, 400, "Select a valid interview round and mode")
    }
    if (mode === "Online" && !validUrl(meetingLink)) return fail(res, 400, "Enter a valid meeting URL")
    if (mode === "Offline" && !String(location).trim()) return fail(res, 400, "Enter an interview location")
    const application = await loadApplication(applicationId)
    if (!application) return fail(res, 404, "Candidate application not found")
    if (!isManagement(req.user)) return fail(res, 403, "Only HR or Admin can schedule interviews")
    if (["Hired", "Rejected"].includes(application.status)) {
      return fail(res, 409, "Finalized applications cannot be scheduled")
    }
    const activeInterviewers = await User.countDocuments({
      _id: { $in: interviewers },
      role: { $in: ["Admin", "HR", "Manager"] },
      isActive: true,
      isDeleted: { $ne: true }
    })
    if (activeInterviewers !== new Set(interviewers.map(String)).size) {
      return fail(res, 400, "One or more interviewers are unavailable")
    }
    const end = new Date(start.getTime() + duration * 60000)
    const conflict = await Interview.findOne({
      status: "Scheduled",
      startsAt: { $lt: end },
      endsAt: { $gt: start },
      $or: [
        { interviewers: { $in: interviewers } },
        { application: applicationId }
      ]
    }).select("_id")
    if (conflict) return fail(res, 409, "An interviewer or candidate already has an interview during this time")
    const interview = await Interview.create({
      application: applicationId,
      startsAt: start,
      endsAt: end,
      durationMinutes: duration,
      interviewers: [...new Set(interviewers)],
      round,
      mode,
      meetingLink: mode === "Online" ? meetingLink : "",
      location: mode === "Offline" ? String(location).trim() : "",
      notes: String(notes).trim().slice(0, 3000),
      createdBy: req.user._id
    })
    if (["Applied", "Screening", "Shortlisted"].includes(application.status)) {
      await Application.updateOne(
        { _id: applicationId },
        {
          $set: { status: "Interview" },
          $push: { statusHistory: { status: "Interview", changedBy: req.user._id, note: "Interview scheduled" } }
        }
      )
    }
    return res.status(201).json({ success: true, message: "Interview scheduled", interview })
  } catch (error) {
    console.error("Schedule interview error:", error.name)
    return fail(res, 500, "Unable to schedule interview")
  }
}

async function getInterviews(req, res) {
  try {
    const { page, limit, skip } = pagination(req.query)
    const filter = { status: { $ne: "Cancelled" } }
    if (req.query.from || req.query.to) {
      filter.startsAt = {}
      if (req.query.from && validDate(req.query.from)) filter.startsAt.$gte = new Date(req.query.from)
      if (req.query.to && validDate(req.query.to)) filter.startsAt.$lte = new Date(req.query.to)
    } else if (req.query.upcoming !== "false") {
      filter.startsAt = { $gte: new Date() }
    }
    if (req.user.role === "Manager") filter.interviewers = req.user._id
    if (!isManagement(req.user) && req.user.role !== "Manager") return fail(res, 403, "You cannot view interviews")
    const [interviews, total] = await Promise.all([
      Interview.find(filter)
        .populate({
          path: "application",
          populate: [
            { path: "candidate", select: "candidateId name email phone experience skills photo" },
            { path: "job", select: "jobId title department", populate: { path: "department", select: "name" } }
          ]
        })
        .populate("interviewers", "name employeeId role")
        .sort({ startsAt: 1 }).skip(skip).limit(limit).lean(),
      Interview.countDocuments(filter)
    ])
    return res.json({ success: true, interviews, total, page, totalPages: Math.ceil(total / limit), timezone: "Asia/Kolkata" })
  } catch (error) {
    return fail(res, 500, "Unable to load interviews")
  }
}

async function updateInterview(req, res) {
  try {
    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid interview ID")
    const interview = await Interview.findById(req.params.id)
    if (!interview) return fail(res, 404, "Interview not found")
    if (req.body.action === "Cancel") {
      if (interview.status !== "Scheduled") return fail(res, 409, "Only scheduled interviews can be cancelled")
      interview.status = "Cancelled"
      interview.cancelledAt = new Date()
    } else if (req.body.action === "Reschedule") {
      const start = new Date(req.body.startsAt)
      const duration = Number(req.body.durationMinutes || interview.durationMinutes)
      if (Number.isNaN(start.getTime()) || start <= new Date() ||
        !Number.isInteger(duration) || duration < 15 || duration > 480) {
        return fail(res, 400, "Select a future interview time and valid duration")
      }
      if (interview.status !== "Scheduled") return fail(res, 409, "Only scheduled interviews can be rescheduled")
      const end = new Date(start.getTime() + duration * 60000)
      const conflict = await Interview.findOne({
        _id: { $ne: interview._id },
        status: "Scheduled",
        startsAt: { $lt: end },
        endsAt: { $gt: start },
        $or: [
          { interviewers: { $in: interview.interviewers } },
          { application: interview.application }
        ]
      }).select("_id")
      if (conflict) return fail(res, 409, "An interviewer or candidate already has an interview during this time")
      interview.startsAt = start
      interview.endsAt = end
      interview.durationMinutes = duration
    } else {
      return fail(res, 400, "Invalid interview action")
    }
    await interview.save()
    const message = req.body.action === "Cancel" ? "Interview cancelled" : "Interview rescheduled"
    return res.json({ success: true, message, interview })
  } catch (error) {
    return fail(res, 400, "Unable to update interview")
  }
}

async function submitInterviewFeedback(req, res) {
  try {
    const { feedback, rating } = req.body
    if (typeof feedback !== "string" || !feedback.trim() || feedback.trim().length > 5000 ||
      !Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
      return fail(res, 400, "Enter feedback and a rating from 1 to 5")
    }
    const interview = await Interview.findById(req.params.id)
    if (!interview) return fail(res, 404, "Interview not found")
    const interviewer = interview.interviewers.some((id) => id.toString() === req.user._id.toString())
    if (!isManagement(req.user) && !(req.user.role === "Manager" && interviewer)) {
      return fail(res, 403, "Only an assigned interviewer may submit feedback")
    }
    if (interview.status === "Cancelled") return fail(res, 409, "Cancelled interviews cannot receive feedback")
    interview.feedback = feedback.trim()
    interview.rating = Number(rating)
    interview.status = "Completed"
    await interview.save()
    return res.json({ success: true, message: "Interview feedback saved", interview })
  } catch (error) {
    return fail(res, 400, "Unable to save interview feedback")
  }
}

async function getOffers(req, res) {
  try {
    if (!isManagement(req.user)) return fail(res, 403, "Offers are restricted to Admin and HR")
    await Offer.updateMany(
      { status: { $in: ["Approved", "Pending Approval"] }, expiresAt: { $lt: new Date() } },
      { $set: { status: "Expired" } }
    )
    const { page, limit, skip } = pagination(req.query)
    const filter = {}
    if (req.query.status) filter.status = req.query.status
    const [offers, total] = await Promise.all([
      Offer.find(filter)
        .populate({
          path: "application",
          populate: [
            { path: "candidate", select: "candidateId name email phone" },
            { path: "job", select: "jobId title" }
          ]
        })
        .populate("department", "name")
        .populate("reportingManager", "name employeeId")
        .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Offer.countDocuments(filter)
    ])
    return res.json({ success: true, offers, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    return fail(res, 500, "Unable to load offers")
  }
}

async function getManagerOffers(req, res) {
  try {
    await Offer.updateMany(
      { reportingManager: req.user._id, status: "Pending Approval", expiresAt: { $lt: new Date() } },
      { $set: { status: "Expired" } }
    )
    const offers = await Offer.find({
      reportingManager: req.user._id,
      status: "Pending Approval",
      managerApproval: "Pending"
    })
      .populate({
        path: "application",
        populate: [
          { path: "candidate", select: "candidateId name email" },
          { path: "job", select: "jobId title" }
        ]
      })
      .populate("department", "name")
      .sort({ createdAt: 1 })
      .lean()
    return res.json({ success: true, offers })
  } catch (error) {
    return fail(res, 500, "Unable to load offers for approval")
  }
}

async function createOffer(req, res) {
  try {
    const {
      applicationId,
      designation,
      department,
      joiningDate,
      salary,
      salaryStructure = "",
      reportingManager,
      expiresAt
    } = req.body
    if (!isValidId(applicationId) || !isValidId(department) || !isValidId(reportingManager)) {
      return fail(res, 400, "Select a valid candidate, department, and reporting manager")
    }
    if (typeof designation !== "string" || !designation.trim() || designation.length > 120 ||
      !validDate(joiningDate) || !validDate(expiresAt) ||
      Number(salary) <= 0 || !Number.isFinite(Number(salary)) ||
      parseIndiaDate(expiresAt, true) <= new Date() ||
    parseIndiaDate(joiningDate) < parseIndiaDate(expiresAt)) {
      return fail(res, 400, "Check designation, salary, joining date, and offer expiry")
    }
    if (String(salaryStructure).length > 3000) return fail(res, 400, "Salary structure is too long")
    const [application, selectedDepartment, manager] = await Promise.all([
      Application.findById(applicationId).populate("job", "department"),
      Department.findById(department),
      User.findOne({ _id: reportingManager, isActive: true, isDeleted: { $ne: true }, role: "Manager" })
    ])
    if (!application || !selectedDepartment || !manager) return fail(res, 404, "Candidate, department, or reporting manager not found")
    if (manager.department !== selectedDepartment.name) {
      return fail(res, 400, "Reporting manager must belong to the selected department")
    }
    if (!["Interview", "HR Discussion", "Shortlisted"].includes(application.status)) {
      return fail(res, 409, "Candidate must be shortlisted before an offer can be created")
    }
    const existing = await Offer.exists({ application: applicationId })
    if (existing) return fail(res, 409, "An offer already exists for this application")
    const offer = await Offer.create({
      application: applicationId,
      designation: designation.trim(),
      department: selectedDepartment._id,
      joiningDate: parseIndiaDate(joiningDate),
      salary: Number(salary),
      salaryStructure: String(salaryStructure).trim(),
      reportingManager: manager._id,
      expiresAt: parseIndiaDate(expiresAt, true),
      status: "Pending Approval",
      approvalStatus: "Pending",
      managerApproval: "Pending",
      createdBy: req.user._id
    })
    return res.status(201).json({ success: true, message: "Offer submitted for approval", offer })
  } catch (error) {
    if (error.code === 11000) return fail(res, 409, "An offer already exists for this application")
    return fail(res, 400, "Unable to create offer")
  }
}

async function managerOfferDecision(req, res) {
  try {
    const { decision } = req.body
    if (!["Approved", "Rejected"].includes(decision)) {
      return fail(res, 400, "Select an approval decision")
    }
    const offer = await Offer.findById(req.params.id)
      .populate("reportingManager", "name employeeId")
    if (!offer) return fail(res, 404, "Offer not found")
    if (!isOfferReportingManager(req.user, offer)) {
      return fail(res, 403, "Only the reporting manager may review this offer")
    }
    if (offer.status !== "Pending Approval" || offer.managerApproval !== "Pending") {
      return fail(res, 409, "This offer is no longer awaiting manager approval")
    }
    offer.managerApproval = decision
    offer.managerApprovedBy = req.user._id
    if (decision === "Rejected") {
      offer.status = "Draft"
      offer.approvalStatus = "Rejected"
    }
    await offer.save()
    return res.json({ success: true, message: `Offer ${decision.toLowerCase()} by reporting manager`, offer })
  } catch (error) {
    return fail(res, 400, "Unable to record manager offer decision")
  }
}

async function resubmitOffer(req, res) {
  try {
    const offer = await Offer.findById(req.params.id)
    if (!offer) return fail(res, 404, "Offer not found")
    if (offer.status !== "Draft" || offer.approvalStatus !== "Rejected") {
      return fail(res, 409, "Only rejected offers can be resubmitted")
    }
    if (offer.expiresAt <= new Date()) return fail(res, 409, "Offer has expired; update its dates before resubmitting")
    offer.status = "Pending Approval"
    offer.approvalStatus = "Pending"
    offer.managerApproval = "Pending"
    offer.managerApprovedBy = null
    offer.approvedBy = null
    offer.approvedAt = null
    await offer.save()
    return res.json({ success: true, message: "Offer resubmitted for approval", offer })
  } catch (error) {
    return fail(res, 400, "Unable to resubmit offer")
  }
}

async function decideOffer(req, res) {
  try {
    const { decision } = req.body
    if (!["Approved", "Rejected"].includes(decision)) return fail(res, 400, "Select an offer approval decision")
    const offer = await Offer.findById(req.params.id)
    if (!offer) return fail(res, 404, "Offer not found")
    if (offer.status !== "Pending Approval") return fail(res, 409, "Offer is not awaiting approval")
    if (offer.managerApproval !== "Approved") return fail(res, 409, "Reporting manager approval is required first")
    offer.approvalStatus = decision
    offer.approvedBy = req.user._id
    offer.approvedAt = new Date()
    offer.status = decision === "Approved" ? "Approved" : "Draft"
    await offer.save()
    return res.json({ success: true, message: `Offer ${decision.toLowerCase()}`, offer })
  } catch (error) {
    return fail(res, 400, "Unable to process offer approval")
  }
}

async function recordOfferResponse(req, res) {
  try {
    const { response, confirm } = req.body
    if (!["Accepted", "Declined"].includes(response) || confirm !== true) {
      return fail(res, 400, "Confirm whether the candidate accepted or declined")
    }
    const offer = await Offer.findById(req.params.id)
    if (!offer) return fail(res, 404, "Offer not found")
    if (offer.status !== "Approved") return fail(res, 409, "Only approved offers can receive a response")
    if (offer.expiresAt < new Date()) {
      offer.status = "Expired"
      await offer.save()
      return fail(res, 409, "Offer has expired")
    }
    offer.status = response
    offer.responseAt = new Date()
    await offer.save()
    if (response === "Accepted") {
      await Application.updateOne(
        { _id: offer.application },
        {
          $set: { status: "Offer Released" },
          $push: { statusHistory: { status: "Offer Released", changedBy: req.user._id, note: "Offer accepted" } }
        }
      )
    }
    return res.json({ success: true, message: `Offer marked ${response.toLowerCase()}`, offer })
  } catch (error) {
    return fail(res, 400, "Unable to record offer response")
  }
}

async function convertCandidate(req, res) {
  const session = await mongoose.startSession()

  try {
    if (req.body?.confirm !== true) {
      return fail(
        res,
        400,
        "Explicit confirmation is required before employee conversion"
      )
    }

    if (!isValidId(req.params.id)) return fail(res, 400, "Invalid offer ID")

    const conversion = await session.withTransaction(async () => {
      const offer = await Offer.findById(req.params.id)
        .populate({ path: "department", select: "name", ordered: true })
        .populate({
          path: "application",
          ordered: true,
          populate: [
            { path: "candidate", ordered: true },
            { path: "job", select: "employmentType", ordered: true }
          ]
        })
        .session(session)

      if (!offer) {
        throw Object.assign(
          new Error("Offer not found"),
          { status: 404 }
        )
      }

      if (offer.status !== "Accepted") {
        throw Object.assign(
          new Error("Only candidates with accepted offers can be converted"),
          { status: 409 }
        )
      }

      if (!offer.department || !offer.application?.candidate || !offer.application.job) {
        throw Object.assign(new Error("Offer details are incomplete"), { status: 409 })
      }
      if (offer.application.status === "Hired") {
        throw Object.assign(
          new Error("This candidate has already been converted"),
          { status: 409 }
        )
      }

      const { candidate, job } = offer.application

      if (
        await User.exists({
          email: candidate.email
        }).session(session)
      ) {
        throw Object.assign(
          new Error("An employee account already exists for this candidate email"),
          { status: 409 }
        )
      }

      const account = await createEmployeeAccount({
        name: candidate.name,
        email: candidate.email,
        phone: candidate.phone,
        department: offer.department.name,
        designation: offer.designation,
        joiningDate: offer.joiningDate,
        employmentType: job.employmentType === "Internship" ? "Intern" : job.employmentType,
        salary: offer.salary
      }, session)

      offer.status = "Converted"

      await offer.save({ session })

      await Application.updateOne(
        { _id: offer.application._id },
        {
          $set: {
            status: "Hired"
          },
          $push: {
            statusHistory: {
              status: "Hired",
              changedBy: req.user._id,
              note: `Converted to employee ${account.employee.employeeId}`
            }
          }
        },
        { session }
      )

      return account
    })

    // Send activation email only after successful conversion

    let emailSent = false

    try {
      emailSent =
        (await require("../services/mailPreview").activation(
          conversion.activationLink
        )) === true

    } catch (error) {
      console.error(
        "Recruitment activation email error:",
        error.name
      )
    }

    res.set("Cache-Control", "no-store")

    return res.status(201).json({
      success: true,

      message: emailSent
        ? "Candidate converted to employee. Activation link and OTP sent."
        : "Candidate converted to employee, but email delivery was not confirmed.",

      emailSent,

      employee: {
        id: conversion.employee._id,
        employeeId: conversion.employee.employeeId,
        name: conversion.employee.name,
        email: conversion.employee.email,
        accountActivated: false
      },

      activationLink: conversion.activationLink
    })

  } catch (error) {
    console.error(
      "Candidate conversion error:",
      error.name
    )

    if (error.status) {
      return fail(res, error.status, error.message)
    }

    if (error.code === 11000) {
      return fail(
        res,
        409,
        "Candidate was converted concurrently or already exists"
      )
    }

    return fail(res, 500, "Unable to convert candidate")

  } finally {
    await session.endSession()
  }
}
async function getMyApplications(req, res) {
  try {
    const candidate = await Candidate.findOne({ email: req.user.email }).select("_id")
    const applications = candidate
      ? await populateApplicationQuery(Application.find({ candidate: candidate._id }))
        .sort({ applicationDate: -1 }).lean()
      : []
    return res.json({
      success: true,
      applications: applications.map(sanitizeEmployeeApplication)
    })
  } catch (error) {
    return fail(res, 500, "Unable to load your applications")
  }
}

module.exports = {
  getOverview,
  getJobs,
  getJob,
  createJob,
  updateJob,
  submitJob,
  managerJobDecision,
  approveJob,
  changeJobState,
  getDepartments,
  getManagers,
  addCandidate,
  updateCandidate,
  uploadCandidatePhoto,
  getCandidates,
  getCandidate,
  updateApplicationStatus,
  updateApplicationNotes,
  addApplicationComment,
  downloadResume,
  getInterviewerList,
  scheduleInterview,
  getInterviews,
  updateInterview,
  submitInterviewFeedback,
  getOffers,
  getManagerOffers,
  createOffer,
  managerOfferDecision,
  resubmitOffer,
  decideOffer,
  recordOfferResponse,
  convertCandidate,
  getMyApplications
}
