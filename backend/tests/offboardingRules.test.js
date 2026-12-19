const test = require("node:test")
const assert = require("node:assert/strict")
const {
  calculateNoticePeriod,
  calculateNoticeProgress,
  calculateSettlement,
  canAccessOffboarding,
  canTransition,
  resolveNoticeRule,
  validateClearanceUpdate,
  validateResignation
} = require("../utils/offboardingRules")
const { parseAsiaKolkataDateTime } = require("../utils/offboardingTime")
const {
  canManageClearance,
  sanitizeOffboarding
} = require("../services/offboardingAccess")

test("notice calculation follows explicit inclusive, calendar, weekend, and holiday rules", () => {
  assert.deepEqual(calculateNoticePeriod({
    startDate: "2026-01-02",
    noticeDays: 3,
    calendarType: "Working Days",
    weekendDays: [0, 6],
    holidays: ["2026-01-05"],
    countStartDate: true
  }), {
    lastWorkingDate: "2026-01-07",
    noticeDays: 3,
    calendarType: "Working Days"
  })

  assert.equal(calculateNoticePeriod({
    startDate: "2026-01-02",
    noticeDays: 2,
    calendarType: "Calendar Days",
    weekendDays: [],
    countStartDate: false
  }).lastWorkingDate, "2026-01-04")
  assert.match(calculateNoticePeriod({
    startDate: "2026-02-30",
    noticeDays: 10,
    calendarType: "Calendar Days",
    weekendDays: [],
    countStartDate: true
  }).error, /valid notice start/)
})

test("notice policy resolution selects the most-specific matching rule and reports ambiguity", () => {
  const broad = { _id: "all", department: "", employmentType: "", probation: null, active: true }
  const specific = { _id: "engineering", department: "Engineering", employmentType: "", probation: null, active: true }
  const match = resolveNoticeRule([broad, specific], {
    department: "Engineering",
    employmentType: "Full Time",
    probation: false
  })
  assert.equal(match.rule._id, "engineering")
  assert.match(resolveNoticeRule([
    specific,
    { ...specific, _id: "duplicate" }
  ], {
    department: "Engineering",
    employmentType: "Full Time",
    probation: false
  }).error, /Multiple equally specific/)
  assert.match(resolveNoticeRule([], {
    department: "Engineering",
    employmentType: "Full Time",
    probation: false
  }).error, /No notice policy/)
})

test("notice progress uses configured working days and clamps completed progress", () => {
  assert.deepEqual(calculateNoticeProgress({
    startDate: "2026-01-02",
    lastWorkingDate: "2026-01-07",
    currentDate: "2026-01-04",
    calendarType: "Working Days",
    weekendDays: [0, 6],
    holidays: ["2026-01-05"]
  }), { servedDays: 1, remainingDays: 2, completionPercentage: 33 })
  assert.equal(calculateNoticeProgress({
    startDate: "2026-01-02",
    lastWorkingDate: "2026-01-02",
    currentDate: "2026-02-01",
    calendarType: "Calendar Days"
  }).completionPercentage, 100)
})

test("offboarding transitions and resignation data reject invalid state or user input", () => {
  assert.equal(canTransition("Draft", "Submitted"), true)
  assert.equal(canTransition("Exit Ready", "Completed"), true)
  assert.equal(canTransition("Completed", "Notice Period"), false)
  assert.equal(validateResignation({
    exitType: "Voluntary Resignation",
    reason: "Prefer Not to Disclose",
    resignationDate: "2026-01-01",
    remarks: "",
    earlyReleaseRequest: false,
    handoverInformation: ""
  }), null)
  assert.match(validateResignation({
    exitType: "Unauthorized",
    reason: "Prefer Not to Disclose",
    resignationDate: "2026-01-01",
    remarks: "",
    earlyReleaseRequest: false,
    handoverInformation: ""
  }), /valid exit type/)
  assert.match(validateClearanceUpdate({ status: "Not Applicable", remarks: "No" }), /reason/)
})

test("settlement arithmetic uses non-negative integer paise and keeps negative net amounts explicit", () => {
  assert.deepEqual(calculateSettlement([
    { description: "Pending payroll reference", kind: "Earning", amountPaise: 10001 },
    { description: "Manual adjustment", kind: "Deduction", amountPaise: 12000 }
  ]), {
    grossEarningsPaise: 10001,
    totalDeductionsPaise: 12000,
    netSettlementPaise: -1999
  })
  assert.match(calculateSettlement([
    { description: "Invalid amount", kind: "Earning", amountPaise: 10.5 }
  ]).error, /integer paise/)
})

test("employee and manager access is limited to owned or explicitly assigned cases", () => {
  const exit = { employee: "employee-1", reportingManager: "manager-1" }
  assert.equal(canAccessOffboarding({ role: "Employee", _id: "employee-1" }, exit), true)
  assert.equal(canAccessOffboarding({ role: "Employee", _id: "employee-2" }, exit), false)
  assert.equal(canAccessOffboarding({ role: "Manager", _id: "manager-1" }, exit), true)
  assert.equal(canAccessOffboarding({ role: "Manager", _id: "manager-2" }, exit), false)
  assert.equal(canManageClearance(
    { role: "Manager", _id: "manager-1" },
    { reportingManager: "manager-1" },
    { responsibleRole: "HR", responsibleUser: "hr-1" }
  ), false)
})

test("employee case serialization excludes HR decisions and confidential history", () => {
  const record = sanitizeOffboarding({
    toObject: () => ({
      employee: "employee-1",
      hrDecision: { comments: "private HR notes" },
      managerDecision: { comments: "manager-only notes" },
      alumni: { privateNotes: "rehire note" },
      accountDeactivatedBy: "hr-1",
      history: [
        { action: "Request submitted" },
        { action: "Confidential settlement updated" },
        { action: "Exit interview completed" }
      ]
    })
  }, "Employee")
  assert.equal("hrDecision" in record, false)
  assert.equal("managerDecision" in record, false)
  assert.equal("alumni" in record, false)
  assert.equal(record.history.length, 1)
})

test("interview date input treats local timestamps as Asia/Kolkata", () => {
  const parsed = parseAsiaKolkataDateTime("2026-01-02T09:30")
  assert.equal(parsed.toISOString(), "2026-01-02T04:00:00.000Z")
  assert.equal(parseAsiaKolkataDateTime("2026-02-30T09:30"), null)
  assert.equal(parseAsiaKolkataDateTime("2026-01-02T09:30").getTime(), parsed.getTime())
})
