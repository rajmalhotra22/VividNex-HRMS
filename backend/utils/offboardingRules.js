const EXIT_TYPES = [
  "Voluntary Resignation",
  "Retirement",
  "Contract Completion",
  "Internship Completion",
  "Mutual Separation",
  "Other Authorized Separation"
]

const RESIGNATION_REASONS = [
  "Career Growth",
  "Higher Education",
  "Personal Reasons",
  "Relocation",
  "Compensation",
  "Work-Life Balance",
  "Other",
  "Prefer Not to Disclose"
]

const OFFBOARDING_STATUSES = [
  "Draft",
  "Submitted",
  "Manager Review",
  "HR Review",
  "Notice Period",
  "Clearance In Progress",
  "Settlement Review",
  "Exit Ready",
  "Completed",
  "Changes Requested",
  "Withdrawal Requested",
  "Withdrawn",
  "Cancelled",
  "Early Release Requested"
]

const TRANSITIONS = {
  Draft: ["Submitted", "Cancelled"],
  Submitted: ["Manager Review", "HR Review", "Notice Period", "Changes Requested", "Withdrawal Requested", "Cancelled"],
  "Manager Review": ["HR Review", "Changes Requested", "Withdrawal Requested", "Early Release Requested"],
  "HR Review": ["Notice Period", "Changes Requested", "Withdrawal Requested", "Early Release Requested"],
  "Notice Period": ["Clearance In Progress", "Early Release Requested", "Withdrawal Requested"],
  "Clearance In Progress": ["Settlement Review", "Early Release Requested"],
  "Settlement Review": ["Exit Ready", "Clearance In Progress"],
  "Exit Ready": ["Completed", "Settlement Review"],
  "Changes Requested": ["Submitted", "Withdrawal Requested", "Cancelled"],
  "Withdrawal Requested": ["Submitted", "Changes Requested", "Withdrawn", "Cancelled"],
  "Early Release Requested": ["HR Review", "Notice Period", "Clearance In Progress"],
  Withdrawn: [],
  Cancelled: [],
  Completed: []
}

const CLEARANCE_STATUSES = ["Pending", "In Progress", "Cleared", "Action Required", "Not Applicable"]
const ASSET_RETURN_STATUSES = ["Pending Return", "Returned", "Under Inspection", "Accepted", "Damaged", "Missing"]
const SETTLEMENT_STATUSES = ["Draft", "Under Verification", "Pending Approval", "Approved", "Payment Recorded", "Completed", "Disputed"]
const EXIT_INTERVIEW_STATUSES = ["Not Scheduled", "Scheduled", "Rescheduled", "Cancelled", "Completed", "Declined"]

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function parseIsoDate(value) {
  return isValidDate(value) ? new Date(`${value}T00:00:00.000Z`) : null
}

function formatIsoDate(value) {
  return value.toISOString().slice(0, 10)
}

function calculateNoticePeriod({
  startDate,
  noticeDays,
  calendarType,
  weekendDays,
  holidays = [],
  countStartDate
}) {
  if (!isValidDate(startDate)) return { error: "Enter a valid notice start date" }
  if (!Number.isInteger(noticeDays) || noticeDays < 1 || noticeDays > 730) {
    return { error: "Notice period must be between 1 and 730 days" }
  }
  if (!["Calendar Days", "Working Days"].includes(calendarType)) {
    return { error: "Configure a calendar or working-day notice rule" }
  }
  if (typeof countStartDate !== "boolean") {
    return { error: "Configure whether the resignation date counts toward notice" }
  }
  const weekends = new Set(weekendDays || [])
  if (calendarType === "Working Days" &&
      (!Array.isArray(weekendDays) || weekendDays.some((day) => !Number.isInteger(day) || day < 0 || day > 6))) {
    return { error: "Configure weekend days before calculating working-day notice" }
  }
  const holidaySet = new Set(holidays)
  if (holidays.some((date) => !isValidDate(date))) return { error: "Configure valid holiday dates" }

  const cursor = parseIsoDate(startDate)
  if (!countStartDate) cursor.setUTCDate(cursor.getUTCDate() + 1)
  let countedDays = 0
  for (let guard = 0; guard < 1100 && countedDays < noticeDays; guard += 1) {
    const isoDate = formatIsoDate(cursor)
    const isWorkingDay = !weekends.has(cursor.getUTCDay()) && !holidaySet.has(isoDate)
    if (calendarType === "Calendar Days" || isWorkingDay) countedDays += 1
    if (countedDays < noticeDays) cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  if (countedDays !== noticeDays) return { error: "Unable to calculate the configured notice period" }
  return { lastWorkingDate: formatIsoDate(cursor), noticeDays, calendarType }
}

function calculateNoticeProgress({
  startDate,
  lastWorkingDate,
  currentDate,
  calendarType,
  weekendDays = [],
  holidays = []
}) {
  if (!isValidDate(startDate) || !isValidDate(lastWorkingDate) ||
      !isValidDate(currentDate) || lastWorkingDate < startDate) {
    return { servedDays: 0, remainingDays: 0, completionPercentage: 0 }
  }
  const start = parseIsoDate(startDate)
  const end = parseIsoDate(lastWorkingDate)
  const today = parseIsoDate(currentDate)
  const cursor = new Date(start)
  const weekends = new Set(weekendDays)
  const holidaySet = new Set(holidays)
  let totalDays = 0
  let servedDays = 0
  while (cursor <= end) {
    const isoDate = formatIsoDate(cursor)
    const counts = calendarType === "Calendar Days" ||
      (!weekends.has(cursor.getUTCDay()) && !holidaySet.has(isoDate))
    if (counts) {
      totalDays += 1
      if (cursor <= today) servedDays += 1
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  const completionPercentage = totalDays
    ? Math.min(100, Math.round((servedDays / totalDays) * 100))
    : 0
  return {
    servedDays,
    remainingDays: Math.max(0, totalDays - servedDays),
    completionPercentage
  }
}

function resolveNoticeRule(rules = [], { department, employmentType, probation }) {
  const matches = rules.filter((rule) =>
    rule.active !== false &&
    (rule.department === "" || rule.department === department) &&
    (rule.employmentType === "" || rule.employmentType === employmentType) &&
    (rule.probation === null || rule.probation === probation)
  )
  if (!matches.length) return { error: "No notice policy matches this department and employment type" }
  const specificity = (rule) =>
    Number(rule.department !== "") + Number(rule.employmentType !== "") + Number(rule.probation !== null)
  const maxSpecificity = Math.max(...matches.map(specificity))
  const best = matches.filter((rule) => specificity(rule) === maxSpecificity)
  if (best.length !== 1) return { error: "Multiple equally specific notice policies match; ask HR to resolve the configuration" }
  return { rule: best[0] }
}

function canTransition(from, to) {
  return Boolean(TRANSITIONS[from]?.includes(to))
}

function canAccessOffboarding(user, exit) {
  if (!user || !exit) return false
  if (["Admin", "HR"].includes(user.role)) return true
  const userId = String(user._id || user.id || "")
  if (user.role === "Employee") return String(exit.employee) === userId
  if (user.role === "Manager") return String(exit.reportingManager) === userId
  return false
}

function validateResignation(input = {}) {
  if (!EXIT_TYPES.includes(input.exitType)) return "Choose a valid exit type"
  if (!RESIGNATION_REASONS.includes(input.reason)) return "Choose a valid resignation reason"
  if (!isValidDate(input.resignationDate)) return "Enter a valid resignation date"
  if (typeof input.remarks !== "string" || input.remarks.length > 2000) return "Remarks must be 2000 characters or fewer"
  if (typeof input.earlyReleaseRequest !== "boolean") return "Specify whether early release is requested"
  if (input.earlyReleaseRequest &&
      (typeof input.earlyReleaseReason !== "string" ||
       input.earlyReleaseReason.trim().length < 8 ||
       input.earlyReleaseReason.length > 1000)) {
    return "Provide an early-release reason between 8 and 1000 characters"
  }
  if (typeof input.handoverInformation !== "string" || input.handoverInformation.length > 5000) {
    return "Handover information must be 5000 characters or fewer"
  }
  return null
}

function validateClearanceUpdate(input = {}) {
  if (!CLEARANCE_STATUSES.includes(input.status)) return "Choose a valid clearance status"
  if (typeof input.remarks !== "string" || input.remarks.length > 2000) return "Clearance remarks must be 2000 characters or fewer"
  if (input.status === "Not Applicable" && input.remarks.trim().length < 8) {
    return "Document a reason for marking clearance not applicable"
  }
  if (input.status === "Action Required" && input.remarks.trim().length < 8) {
    return "Document the required corrective action"
  }
  return null
}

function validateSettlementRows(rows = []) {
  if (!Array.isArray(rows) || rows.length > 100) return "Settlement must contain 100 or fewer line items"
  for (const row of rows) {
    if (!row || typeof row.description !== "string" || !row.description.trim() ||
        row.description.trim().length > 160 ||
        !Number.isSafeInteger(row.amountPaise) || row.amountPaise < 0 ||
        !["Earning", "Deduction"].includes(row.kind)) {
      return "Every settlement line requires a description, non-negative integer paise amount, and valid kind"
    }
  }
  return null
}

function calculateSettlement(rows = []) {
  const validationError = validateSettlementRows(rows)
  if (validationError) return { error: validationError }
  const grossEarningsPaise = rows
    .filter((row) => row.kind === "Earning")
    .reduce((sum, row) => sum + row.amountPaise, 0)
  const totalDeductionsPaise = rows
    .filter((row) => row.kind === "Deduction")
    .reduce((sum, row) => sum + row.amountPaise, 0)
  if (!Number.isSafeInteger(grossEarningsPaise) || !Number.isSafeInteger(totalDeductionsPaise)) {
    return { error: "Settlement total exceeds the supported currency range" }
  }
  return {
    grossEarningsPaise,
    totalDeductionsPaise,
    netSettlementPaise: grossEarningsPaise - totalDeductionsPaise
  }
}

module.exports = {
  ASSET_RETURN_STATUSES,
  CLEARANCE_STATUSES,
  EXIT_INTERVIEW_STATUSES,
  EXIT_TYPES,
  OFFBOARDING_STATUSES,
  RESIGNATION_REASONS,
  SETTLEMENT_STATUSES,
  calculateNoticePeriod,
  calculateNoticeProgress,
  calculateSettlement,
  canAccessOffboarding,
  canTransition,
  isValidDate,
  resolveNoticeRule,
  validateClearanceUpdate,
  validateResignation,
  validateSettlementRows
}
