const pipelineStages = [
  "Applied",
  "Screening",
  "Shortlisted",
  "Interview",
  "HR Discussion",
  "Offer Released",
  "Hired",
  "Rejected"
]

const sources = [
  "LinkedIn",
  "Referral",
  "Careers Page",
  "Job Board",
  "Agency",
  "Other"
]

function isManagement(user) {
  return ["Admin", "HR"].includes(user?.role)
}

function isAssignedManager(user, job) {
  const managerId = job?.hiringManager?._id || job?.hiringManager
  return user?.role === "Manager" &&
    managerId?.toString?.() === user._id.toString()
}

function isOfferReportingManager(user, offer) {
  const managerId = offer?.reportingManager?._id || offer?.reportingManager
  return user?.role === "Manager" &&
    managerId?.toString?.() === user._id.toString()
}

function requiresFinalConfirmation(status) {
  return ["Hired", "Rejected"].includes(status)
}

function parseIndiaDate(value, endOfDay = false) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const calendarDate = new Date(`${value}T00:00:00.000Z`)
    if (!Number.isFinite(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== value) {
      return new Date(Number.NaN)
    }
    return new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}+05:30`)
  }
  return new Date(value)
}

function sanitizeEmployeeApplication(application) {
  const {
    notes,
    rejectionReason,
    comments,
    assignedRecruiter,
    statusHistory,
    ...record
  } = application
  return {
    ...record,
    statusHistory: (statusHistory || []).map(({ status, changedAt }) => ({
      status,
      changedAt
    }))
  }
}

function canAccessJob(user, job) {
  if (isManagement(user)) return true
  if (user?.role === "Employee") {
    return job.status === "Open" &&
      job.approvalStatus === "Approved" &&
      new Date(job.applicationDeadline) >= new Date()
  }
  return user?.role === "Manager" &&
    job.department?.name === user.department &&
    (["Open", "Pending Approval"].includes(job.status) || isAssignedManager(user, job))
}

function canAccessApplication(user, application) {
  if (!application) return false
  if (isManagement(user)) return true
  if (user?.role === "Manager") {
    return application.assignedRecruiter?.toString?.() === user._id.toString() ||
      application.job?.department?.name === user.department &&
      (
        application.job?.hiringManager?._id?.toString?.() === user._id.toString() ||
        application.interviewers?.some((id) => id.toString() === user._id.toString())
      )
  }
  return user?.role === "Employee" &&
    application.candidate?.email === user.email
}

function validateJobInput(body) {
  if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 120) {
    return "Enter a valid job title"
  }
  if (typeof body.description !== "string" || !body.description.trim() || body.description.length > 12000) {
    return "Enter a valid job description"
  }
  if (typeof body.location !== "string" || !body.location.trim() || body.location.length > 120) {
    return "Enter a valid job location"
  }
  const minExperience = Number(body.minimumExperience)
  const maxExperience = Number(body.maximumExperience)
  const minSalary = Number(body.minimumSalary || 0)
  const maxSalary = Number(body.maximumSalary || 0)
  const vacancies = Number(body.vacancies)
  if (![minExperience, maxExperience, minSalary, maxSalary].every(Number.isFinite) ||
      minExperience < 0 || maxExperience < minExperience ||
      minSalary < 0 || maxSalary < minSalary ||
      !Number.isInteger(vacancies) || vacancies < 1 || vacancies > 1000) {
    return "Check experience, salary range, and vacancy values"
  }
  if (!["Remote", "Hybrid", "On-site"].includes(body.workplace)) {
    return "Select a valid workplace arrangement"
  }
  if (!["Full Time", "Part Time", "Internship", "Contract"].includes(body.employmentType)) {
    return "Select a valid employment type"
  }
  if (!Array.isArray(body.requiredSkills) ||
      body.requiredSkills.some((skill) => typeof skill !== "string" || skill.trim().length > 60)) {
    return "Required skills must be a list of short text values"
  }
  if (!body.applicationDeadline || !Number.isFinite(parseIndiaDate(body.applicationDeadline, true).getTime())) {
    return "Select a valid application deadline"
  }
  return null
}

function validateCandidateInput(body) {
  if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100) {
    return "Enter a valid candidate name"
  }
  if (typeof body.email !== "string" || body.email.trim().length > 254 ||
      !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(body.email.trim())) {
    return "Enter a valid email address"
  }
  if (typeof body.phone !== "string" || !/^[+\d() -]{7,20}$/.test(body.phone.trim())) {
    return "Enter a valid phone number"
  }
  for (const field of ["location", "currentCompany", "education", "noticePeriod"]) {
    if (body[field] !== undefined &&
      (typeof body[field] !== "string" || body[field].length > 500)) {
      return "Candidate profile details are too long"
    }
  }
  const experience = Number(body.experience || 0)
  const currentSalary = Number(body.currentSalary || 0)
  const expectedSalary = Number(body.expectedSalary || 0)
  if (![experience, currentSalary, expectedSalary].every(Number.isFinite) ||
      experience < 0 || experience > 60 || currentSalary < 0 || expectedSalary < 0) {
    return "Experience and salary values must be valid non-negative numbers"
  }
  return null
}

function isValidStatus(status) {
  return pipelineStages.includes(status)
}

module.exports = {
  pipelineStages,
  sources,
  isManagement,
  isAssignedManager,
  isOfferReportingManager,
  canAccessJob,
  canAccessApplication,
  validateJobInput,
  validateCandidateInput,
  isValidStatus,
  requiresFinalConfirmation,
  parseIndiaDate,
  sanitizeEmployeeApplication
}
