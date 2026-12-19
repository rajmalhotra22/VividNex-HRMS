const fs = require("node:fs/promises")
const mongoose = require("mongoose")
const AssetAllocation = require("../models/AssetAllocation")
const ExitClearance = require("../models/ExitClearance")
const ExitDocument = require("../models/ExitDocument")
const ExitFile = require("../models/ExitFile")
const ExitInterview = require("../models/ExitInterview")
const FinalSettlement = require("../models/FinalSettlement")
const Offboarding = require("../models/Offboarding")
const OffboardingConfig = require("../models/OffboardingConfig")
const Payroll = require("../models/Payroll")
const RecruitmentInterview = require("../models/RecruitmentInterview")
const User = require("../models/User")
const {
  canTransition,
  calculateSettlement,
  isValidDate,
  validateClearanceUpdate,
  validateSettlementRows
} = require("../utils/offboardingRules")
const {
  canManageClearance,
  hasOffboardingAccess,
  isAuthorizedManager,
  isEmployeeSelf
} = require("../services/offboardingAccess")
const {
  getExitFilePath,
  removeExitFile,
  saveExitFile
} = require("../services/offboardingStorage")
const {
  formatAsiaKolkataDateTime,
  parseAsiaKolkataDateTime
} = require("../utils/offboardingTime")
const { getIndiaDate } = require("../utils/attendanceTime")

function actorId(req) {
  return req.user._id
}

function sendError(res, error, fallback = "Unable to complete offboarding request") {
  if (error.status) return res.status(error.status).json({ success: false, message: error.message })
  if (error.name === "ValidationError") return res.status(400).json({ success: false, message: "Invalid offboarding details" })
  if (error.code === 11000) return res.status(409).json({ success: false, message: "This offboarding record already exists" })
  console.error("Offboarding details error:", error.name)
  return res.status(500).json({ success: false, message: fallback })
}

async function loadExit(id) {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error("Invalid offboarding identifier")
    error.status = 400
    throw error
  }
  const exit = await Offboarding.findById(id)
  if (!exit) {
    const error = new Error("Offboarding record not found")
    error.status = 404
    throw error
  }
  return exit
}

function verifyExitAccess(req, res, exit) {
  if (!hasOffboardingAccess(req.user, exit)) {
    res.status(403).json({ success: false, message: "You are not authorized to access this offboarding record" })
    return false
  }
  return true
}

function requireHr(req, res) {
  if (["Admin", "HR"].includes(req.user.role)) return true
  res.status(403).json({ success: false, message: "Only Admin or HR may perform this action" })
  return false
}

function addHistory(exit, req, action, details = "") {
  exit.history.push({
    actor: actorId(req),
    action,
    comments: String(details || "").trim().slice(0, 2000),
    fromStatus: exit.status,
    toStatus: exit.status
  })
}

function sanitizeClearance(clearance, role, userId) {
  if (!clearance) return null
  const result = clearance.toObject()
  result.items = result.items.filter((item) => {
    if (role !== "Manager") return true
    return item.responsibleRole === "Manager" && (
      !item.responsibleUser || String(item.responsibleUser) === String(userId)
    )
  }).map((item) => {
    if (role === "Admin" || role === "HR") return item
    const safe = { ...item }
    delete safe.remarks
    delete safe.evidenceFiles
    delete safe.history
    delete safe.completedBy
    return safe
  })
  return result
}

const getClearances = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    const clearance = await ExitClearance.findOne({ offboarding: exit._id })
    res.status(200).json({
      success: true,
      clearance: sanitizeClearance(clearance, req.user.role, req.user._id)
    })
  } catch (error) {
    sendError(res, error, "Unable to load exit clearances")
  }
}

const updateClearance = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!exit.active) return res.status(409).json({ success: false, message: "Completed or cancelled offboarding cannot be changed" })
    if (!["Admin", "HR", "Manager"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Employees cannot certify exit clearances" })
    }
    const clearance = await ExitClearance.findOne({ offboarding: exit._id })
    const item = clearance?.items.id(req.params.itemId)
    if (!item) return res.status(404).json({ success: false, message: "Exit clearance item not found" })
    if (!canManageClearance(req.user, exit, item)) {
      return res.status(403).json({ success: false, message: "You are not assigned to this department clearance" })
    }
    const validationError = validateClearanceUpdate(req.body)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    if (["Cleared", "Not Applicable"].includes(req.body.status) &&
        String(req.body.remarks || "").trim().length < 3) {
      return res.status(400).json({ success: false, message: "Add completion evidence or a reason before closing this clearance" })
    }
    const previousStatus = item.status
    item.status = req.body.status
    item.remarks = String(req.body.remarks || "").trim()
    item.completedBy = ["Cleared", "Not Applicable"].includes(item.status) ? actorId(req) : undefined
    item.completedAt = ["Cleared", "Not Applicable"].includes(item.status) ? new Date() : undefined
    item.history.push({
      actor: actorId(req),
      fromStatus: previousStatus,
      toStatus: item.status,
      remarks: item.remarks
    })
    await clearance.save()
    addHistory(exit, req, "Exit clearance updated", `${item.department}: ${previousStatus} to ${item.status}`)
    await exit.save()
    res.status(200).json({
      success: true,
      clearance: sanitizeClearance(clearance, req.user.role, req.user._id)
    })
  } catch (error) {
    sendError(res, error, "Unable to update exit clearance")
  }
}

const getAssets = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    const assets = await AssetAllocation.find({
      employee: exit.employee,
      $or: [
        { status: { $in: ["Allocated", "Acknowledged"] } },
        { "exitReturn.offboarding": exit._id }
      ]
    }).select("assetId assetName category serialNumber condition status allocationDate acknowledgedAt mandatory remarks exitReturn").sort({ assetName: 1 }).lean()
    res.status(200).json({ success: true, assets })
  } catch (error) {
    sendError(res, error, "Unable to load assigned assets")
  }
}

const returnAsset = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!exit.active) return res.status(409).json({ success: false, message: "Completed or cancelled offboarding cannot be changed" })
    if (!requireHr(req, res)) return
    if (req.body.confirm !== true) {
      return res.status(400).json({ success: false, message: "Confirm the return of this specific asset" })
    }
    const condition = req.body.conditionAtReturn
    if (!["New", "Good", "Fair", "Needs Repair", "Damaged", "Missing"].includes(condition)) {
      return res.status(400).json({ success: false, message: "Choose an asset return condition" })
    }
    const remarks = String(req.body.remarks || "").trim()
    if (remarks.length < 5 || remarks.length > 1000) {
      return res.status(400).json({ success: false, message: "Provide asset return notes between 5 and 1000 characters" })
    }
    const asset = await AssetAllocation.findOne({
      _id: req.params.assetId,
      employee: exit.employee,
      status: { $in: ["Allocated", "Acknowledged"] }
    })
    if (!asset) return res.status(404).json({ success: false, message: "Active employee asset allocation not found" })
    asset.status = "Returned"
    asset.exitReturn = {
      offboarding: exit._id,
      returnedAt: new Date(),
      acceptedBy: actorId(req),
      conditionAtReturn: condition,
      remarks,
      evidenceFiles: []
    }
    asset.history.push({
      employee: exit.employee,
      status: "Returned",
      actor: actorId(req),
      remarks: `Offboarding return: ${remarks.slice(0, 250)}`
    })
    await asset.save()
    addHistory(exit, req, "Company asset return recorded", asset.assetId)
    await exit.save()
    res.status(200).json({ success: true, message: "Asset return recorded; no automatic recovery or payroll deduction was created" })
  } catch (error) {
    sendError(res, error, "Unable to record asset return")
  }
}

const getUpcomingInterviews = async (req, res) => {
  try {
    const filter = {
      scheduledAt: { $gte: new Date() },
      status: { $in: ["Scheduled", "Rescheduled"] }
    }
    if (req.user.role === "Employee") {
      filter.employee = req.user._id
    } else if (req.user.role === "Manager") {
      const assigned = await Offboarding.find({ reportingManager: req.user._id })
        .select("_id")
        .lean()
      filter.$or = [
        { interviewer: req.user._id },
        { offboarding: { $in: assigned.map((item) => item._id) } }
      ]
    }
    let interviews = await ExitInterview.find(filter)
      .select("offboarding employee interviewer scheduledAt endsAt durationMinutes timezone status mode meetingLink location notes")
      .populate("employee", "name employeeId department designation")
      .populate("interviewer", "name employeeId department designation role")
      .sort({ scheduledAt: 1 })
      .limit(100)
      .lean()
    if (["Manager", "Employee"].includes(req.user.role)) {
      interviews = interviews.map(({ notes, ...interview }) => interview)
    }
    res.status(200).json({ success: true, timezone: "Asia/Kolkata", interviews })
  } catch (error) {
    sendError(res, error, "Unable to load upcoming exit interviews")
  }
}

function serializeInterview(interview, role) {
  if (!interview) return null
  const result = interview.toObject()
  if (!["Admin", "HR"].includes(role)) {
    delete result.confidentialNotes
    delete result.completedBy
    delete result.history
    if (role === "Manager") delete result.responses
    if (role === "Employee") {
      result.responses = result.responses.map((item) => ({
        _id: item._id,
        question: item.question,
        category: item.category,
        required: item.required,
        answer: item.answer
      }))
    }
  }
  return result
}

function parseInterviewInput(body) {
  const scheduledAt = parseAsiaKolkataDateTime(body.scheduledAt)
  const durationMinutes = Number(body.durationMinutes)
  if (!scheduledAt || !Number.isInteger(durationMinutes) ||
      durationMinutes < 15 || durationMinutes > 480) return null
  return {
    scheduledAt,
    endsAt: new Date(scheduledAt.getTime() + durationMinutes * 60 * 1000),
    durationMinutes
  }
}

const getExitInterview = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    const interview = await ExitInterview.findOne({ offboarding: exit._id })
      .populate("interviewer", "name employeeId department designation")
    res.status(200).json({ success: true, interview: serializeInterview(interview, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to load exit interview")
  }
}

const scheduleExitInterview = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    const input = parseInterviewInput(req.body)
    if (!input || !mongoose.isValidObjectId(req.body.interviewerId)) {
      return res.status(400).json({ success: false, message: "Enter a valid India-local interview time, duration, and interviewer" })
    }
    if (input.scheduledAt <= new Date()) {
      return res.status(400).json({ success: false, message: "Schedule the interview for a future time" })
    }
    const interviewer = await User.findOne({
      _id: req.body.interviewerId,
      role: { $in: ["Admin", "HR", "Manager"] },
      isActive: true,
      isDeleted: { $ne: true }
    }).select("_id")
    if (!interviewer) return res.status(404).json({ success: false, message: "Active interviewer not found" })
    const currentInterview = await ExitInterview.findOne({ offboarding: exit._id }).select("_id")
    const conflictFilter = {
      interviewer: interviewer._id,
      status: { $in: ["Scheduled", "Rescheduled"] },
      scheduledAt: { $lt: input.endsAt },
      endsAt: { $gt: input.scheduledAt }
    }
    if (currentInterview) conflictFilter._id = { $ne: currentInterview._id }
    const [exitConflict, recruitmentConflict] = await Promise.all([
      ExitInterview.findOne(conflictFilter).select("_id"),
      RecruitmentInterview.findOne({
        interviewers: interviewer._id,
        status: "Scheduled",
        startsAt: { $lt: input.endsAt },
        endsAt: { $gt: input.scheduledAt }
      }).select("_id")
    ])
    if (exitConflict || recruitmentConflict) {
      return res.status(409).json({ success: false, message: "The interviewer already has a scheduled interview during this time" })
    }
    const mode = req.body.mode
    if (!["Online", "Offline"].includes(mode)) {
      return res.status(400).json({ success: false, message: "Choose Online or Offline interview mode" })
    }
    const meetingLink = String(req.body.meetingLink || "").trim()
    const location = String(req.body.location || "").trim()
    if ((mode === "Online" && meetingLink && !/^https:\/\/\S+$/i.test(meetingLink)) ||
        (mode === "Offline" && !location) || meetingLink.length > 500 || location.length > 200) {
      return res.status(400).json({ success: false, message: "Provide a secure HTTPS meeting link or an interview location" })
    }
    const interview = await ExitInterview.findOneAndUpdate(
      { offboarding: exit._id },
      {
        $set: {
          employee: exit.employee,
          interviewer: interviewer._id,
          scheduledAt: input.scheduledAt,
          endsAt: input.endsAt,
          durationMinutes: input.durationMinutes,
          timezone: "Asia/Kolkata",
          status: "Scheduled",
          mode,
          meetingLink: mode === "Online" ? meetingLink : "",
          location: mode === "Offline" ? location : "",
          notes: String(req.body.notes || "").trim().slice(0, 3000)
        },
        $push: { history: { actor: actorId(req), action: "Exit interview scheduled" } }
      },
      { upsert: true, returnDocument: "after", runValidators: true }
    ).populate("interviewer", "name employeeId department designation")
    addHistory(exit, req, "Exit interview scheduled", formatAsiaKolkataDateTime(input.scheduledAt))
    await exit.save()
    res.status(200).json({ success: true, interview: serializeInterview(interview, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to schedule exit interview")
  }
}

const updateExitInterview = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    const interview = await ExitInterview.findOne({ offboarding: exit._id })
    if (!interview) return res.status(404).json({ success: false, message: "Exit interview not found" })
    if (isEmployeeSelf(req.user, exit)) {
      if (req.body.employeeConsent !== true || !Array.isArray(req.body.responses) ||
          req.body.responses.length > 100) {
        return res.status(400).json({ success: false, message: "Explicit consent and valid interview responses are required" })
      }
      if (["Cancelled", "Declined"].includes(interview.status)) {
        return res.status(409).json({ success: false, message: "This exit interview is not accepting responses" })
      }
      const currentQuestions = new Map(interview.responses.map((item) => [String(item._id), item]))
      for (const response of req.body.responses) {
        const item = currentQuestions.get(String(response.id))
        if (!item || typeof response.answer !== "string" || response.answer.length > 3000) {
          return res.status(400).json({ success: false, message: "An interview response is invalid" })
        }
        item.answer = response.answer.trim()
      }
      if (interview.responses.some((item) => item.required && !item.answer.trim())) {
        return res.status(400).json({ success: false, message: "Complete every required exit interview response" })
      }
      interview.employeeConsent = true
      interview.history.push({ actor: actorId(req), action: "Employee submitted exit interview responses" })
      await interview.save()
      res.status(200).json({ success: true, interview: serializeInterview(interview, req.user.role) })
      return
    }
    if (!requireHr(req, res)) return
    const status = req.body.status
    if (status === "Cancelled" || status === "Rescheduled") {
      if (status === "Cancelled") {
        interview.status = status
      } else {
        const input = parseInterviewInput(req.body)
        if (!input) return res.status(400).json({ success: false, message: "Provide valid interview time and duration" })
        const conflict = await ExitInterview.findOne({
          _id: { $ne: interview._id },
          interviewer: interview.interviewer,
          status: { $in: ["Scheduled", "Rescheduled"] },
          scheduledAt: { $lt: input.endsAt },
          endsAt: { $gt: input.scheduledAt }
        }).select("_id")
        const recruitmentConflict = await RecruitmentInterview.findOne({
          interviewers: interview.interviewer,
          status: "Scheduled",
          startsAt: { $lt: input.endsAt },
          endsAt: { $gt: input.scheduledAt }
        }).select("_id")
        if (conflict || recruitmentConflict) {
          return res.status(409).json({ success: false, message: "The interviewer already has a scheduled interview during this time" })
        }
        interview.scheduledAt = input.scheduledAt
        interview.endsAt = input.endsAt
        interview.durationMinutes = input.durationMinutes
        interview.status = status
      }
    } else if (status === "Completed") {
      const confidentialNotes = String(req.body.confidentialNotes || "").trim()
      if (confidentialNotes.length > 5000) return res.status(400).json({ success: false, message: "Interview notes exceed 5000 characters" })
      interview.confidentialNotes = confidentialNotes
      interview.completedAt = new Date()
      interview.completedBy = actorId(req)
      interview.status = status
    } else {
      return res.status(400).json({ success: false, message: "Choose Rescheduled, Cancelled, or Completed" })
    }
    interview.history.push({ actor: actorId(req), action: `Exit interview ${status.toLowerCase()}` })
    await interview.save()
    addHistory(exit, req, `Exit interview ${status.toLowerCase()}`)
    await exit.save()
    res.status(200).json({ success: true, interview: serializeInterview(interview, req.user.role) })
  } catch (error) {
    sendError(res, error, "Unable to update exit interview")
  }
}

const getSettlement = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!["Admin", "HR"].includes(req.user.role) && !isEmployeeSelf(req.user, exit)) {
      return res.status(403).json({ success: false, message: "You cannot view this settlement" })
    }
    const settlement = await FinalSettlement.findOne({ offboarding: exit._id }).lean()
    if (!["Admin", "HR"].includes(req.user.role) &&
        (!settlement?.employeeVisible || ["Draft", "Under Verification", "Pending Approval", "Disputed"].includes(settlement?.status))) {
      return res.status(200).json({ success: true, settlement: null })
    }
    if (settlement) delete settlement.__v
    res.status(200).json({ success: true, settlement })
  } catch (error) {
    sendError(res, error, "Unable to load final settlement")
  }
}

const getSettlementSources = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    const payroll = await Payroll.find({ employee: exit.employee })
      .select("month status netSalary")
      .sort({ month: -1 })
      .limit(36)
      .lean()
    const existing = await FinalSettlement.findOne({ offboarding: exit._id })
      .select("lineItems.sourceReference lineItems.source")
      .lean()
    const usedMonths = new Set((existing?.lineItems || [])
      .filter((line) => line.source === "Pending Payroll Reference")
      .map((line) => line.sourceReference))
    const pending = payroll.filter((item) => item.status !== "Paid").map((item) => ({
      month: item.month,
      amountPaise: Number.isFinite(item.netSalary) ? Math.round(item.netSalary * 100) : null,
      alreadyReferenced: usedMonths.has(item.month)
    }))
    const excludedPaidPayrollCount = payroll.filter((item) => item.status === "Paid").length
    res.status(200).json({
      success: true,
      pendingPayrollReferences: pending,
      paidPayrollExcludedCount: excludedPaidPayrollCount,
      note: "Payroll references are proposals only. Paid payroll is excluded and no payroll record is changed."
    })
  } catch (error) {
    sendError(res, error, "Unable to load settlement references")
  }
}

async function validateSettlementReferences(exit, rows, currentSettlement) {
  const payrollReferences = rows.filter((row) => row.source === "Pending Payroll Reference")
  const months = new Set()
  for (const row of payrollReferences) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(row.sourceReference || "") || months.has(row.sourceReference)) {
      const error = new Error("Each pending payroll reference must contain a unique valid payroll month")
      error.status = 400
      throw error
    }
    months.add(row.sourceReference)
    const lastWorkingDate = exit.notice.confirmedLastWorkingDate || exit.notice.proposedLastWorkingDate
    if (lastWorkingDate && row.sourceReference > lastWorkingDate.slice(0, 7)) {
      const error = new Error("Payroll references after the proposed last working month cannot be included")
      error.status = 409
      throw error
    }
    if (currentSettlement?.lineItems?.some((existing) =>
      existing.source === "Pending Payroll Reference" &&
      existing.sourceReference === row.sourceReference &&
      String(existing._id) !== String(row._id || row.id || "")
    )) {
      const error = new Error("This payroll month is already referenced in the settlement")
      error.status = 409
      throw error
    }
    const usedInAnotherSettlement = await FinalSettlement.findOne({
      employee: exit.employee,
      offboarding: { $ne: exit._id },
      "lineItems.source": "Pending Payroll Reference",
      "lineItems.sourceReference": row.sourceReference
    }).select("_id")
    if (usedInAnotherSettlement) {
      const error = new Error("This payroll month is already referenced by another employee settlement")
      error.status = 409
      throw error
    }
  }
  if (months.size) {
    const payroll = await Payroll.find({
      employee: exit.employee,
      month: { $in: Array.from(months) }
    }).select("month status").lean()
    const eligible = new Set(payroll.filter((item) => item.status !== "Paid").map((item) => item.month))
    const invalid = Array.from(months).find((month) => !eligible.has(month))
    if (invalid) {
      const error = new Error(`Payroll ${invalid} is missing or already paid; it cannot be added as a pending reference`)
      error.status = 409
      throw error
    }
  }
}

const updateSettlement = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    if (!Array.isArray(req.body.lineItems)) {
      return res.status(400).json({ success: false, message: "Settlement line items must be an array" })
    }
    const validationError = validateSettlementRows(req.body.lineItems)
    if (validationError) return res.status(400).json({ success: false, message: validationError })
    const current = await FinalSettlement.findOne({ offboarding: exit._id })
    if (current && !["Draft", "Under Verification", "Disputed"].includes(current.status)) {
      return res.status(409).json({ success: false, message: "Approved or completed settlement lines are immutable; create a documented revision" })
    }
    await validateSettlementReferences(exit, req.body.lineItems, current)
    const lines = req.body.lineItems.map((item) => ({
      description: item.description.trim(),
      kind: item.kind,
      amountPaise: item.amountPaise,
      source: item.source || "Manual",
      sourceReference: String(item.sourceReference || "").trim(),
      notes: String(item.notes || "").trim().slice(0, 1000),
      enteredBy: actorId(req),
      enteredAt: new Date()
    }))
    const totals = calculateSettlement(lines)
    if (totals.error) return res.status(400).json({ success: false, message: totals.error })
    const settlement = await FinalSettlement.findOneAndUpdate(
      { offboarding: exit._id },
      {
        $set: {
          employee: exit.employee,
          lineItems: lines,
          ...totals,
          status: current?.status === "Disputed" ? "Under Verification" : (current?.status || "Draft"),
          employeeVisible: current?.employeeVisible || false,
          updatedBy: actorId(req)
        },
        $push: {
          auditHistory: {
            actor: actorId(req),
            action: "Settlement lines updated",
            details: `${lines.length} line items; net amount in paise`
          }
        }
      },
      { upsert: true, returnDocument: "after", runValidators: true }
    )
    addHistory(exit, req, "Confidential settlement updated")
    await exit.save()
    res.status(200).json({ success: true, settlement })
  } catch (error) {
    sendError(res, error, "Unable to update final settlement")
  }
}

const submitSettlement = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    const settlement = await FinalSettlement.findOne({ offboarding: exit._id })
    if (!settlement || !["Draft", "Under Verification"].includes(settlement.status)) {
      return res.status(409).json({ success: false, message: "Only a draft settlement can be submitted for approval" })
    }
    settlement.status = "Pending Approval"
    settlement.updatedBy = actorId(req)
    settlement.auditHistory.push({
      actor: actorId(req),
      action: "Settlement submitted for approval",
      details: String(req.body.comments || "").trim().slice(0, 2000)
    })
    await settlement.save()
    res.status(200).json({ success: true, settlement })
  } catch (error) {
    sendError(res, error, "Unable to submit settlement")
  }
}

const approveSettlement = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    const settlement = await FinalSettlement.findOne({ offboarding: exit._id })
    if (!settlement || settlement.status !== "Pending Approval") {
      return res.status(409).json({ success: false, message: "Settlement is not awaiting approval" })
    }
    if (String(settlement.updatedBy) === String(actorId(req))) {
      return res.status(403).json({ success: false, message: "Settlement approver must differ from the user who last edited the settlement" })
    }
    const comments = String(req.body.comments || "").trim()
    if (comments.length < 8) return res.status(400).json({ success: false, message: "Add approval comments" })
    settlement.status = "Approved"
    settlement.approval = { approvedBy: actorId(req), approvedAt: new Date(), comments }
    settlement.auditHistory.push({ actor: actorId(req), action: "Settlement approved", details: comments })
    await settlement.save()
    res.status(200).json({ success: true, settlement })
  } catch (error) {
    sendError(res, error, "Unable to approve settlement")
  }
}

const recordSettlementPayment = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    const settlement = await FinalSettlement.findOne({ offboarding: exit._id })
    if (!settlement || settlement.status !== "Approved") {
      return res.status(409).json({ success: false, message: "Only an approved settlement can have a payment record" })
    }
    if (req.body.confirm !== true) {
      return res.status(400).json({ success: false, message: "Confirm that payment was processed outside this system" })
    }
    const reference = String(req.body.reference || "").trim()
    const notes = String(req.body.notes || "").trim()
    if (reference.length < 3 || reference.length > 160 || notes.length > 1000) {
      return res.status(400).json({ success: false, message: "Provide a valid payment reference and optional notes" })
    }
    settlement.status = "Payment Recorded"
    settlement.paymentRecord = { recordedBy: actorId(req), recordedAt: new Date(), reference, notes }
    settlement.auditHistory.push({
      actor: actorId(req),
      action: "External payment recorded",
      details: "This system did not initiate a payment"
    })
    await settlement.save()
    res.status(200).json({ success: true, message: "Payment reference recorded; no payment was initiated", settlement })
  } catch (error) {
    sendError(res, error, "Unable to record settlement payment")
  }
}

const completeSettlement = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    const settlement = await FinalSettlement.findOne({ offboarding: exit._id })
    if (!settlement || settlement.status !== "Payment Recorded" || req.body.confirm !== true) {
      return res.status(409).json({ success: false, message: "Confirm a recorded payment before completing the settlement" })
    }
    settlement.status = "Completed"
    settlement.auditHistory.push({ actor: actorId(req), action: "Settlement marked completed" })
    await settlement.save()
    res.status(200).json({ success: true, settlement })
  } catch (error) {
    sendError(res, error, "Unable to complete settlement")
  }
}

const publishSettlement = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    const settlement = await FinalSettlement.findOne({ offboarding: exit._id })
    if (!settlement || !["Approved", "Payment Recorded", "Completed"].includes(settlement.status)) {
      return res.status(409).json({ success: false, message: "Only an approved settlement may be shared with the employee" })
    }
    settlement.employeeVisible = req.body.visible === true
    settlement.auditHistory.push({
      actor: actorId(req),
      action: settlement.employeeVisible ? "Settlement shared with employee" : "Settlement visibility withdrawn"
    })
    await settlement.save()
    res.status(200).json({ success: true, settlement })
  } catch (error) {
    sendError(res, error, "Unable to update settlement visibility")
  }
}

const raiseSettlementDispute = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!isEmployeeSelf(req.user, exit)) {
      return res.status(403).json({ success: false, message: "Only the exiting employee may raise a settlement query" })
    }
    const settlement = await FinalSettlement.findOne({ offboarding: exit._id })
    if (!settlement?.employeeVisible || !["Approved", "Payment Recorded", "Completed"].includes(settlement.status)) {
      return res.status(409).json({ success: false, message: "No published settlement is available for a query" })
    }
    const comments = String(req.body.comments || "").trim()
    if (comments.length < 8 || comments.length > 2000) {
      return res.status(400).json({ success: false, message: "Provide a settlement query between 8 and 2000 characters" })
    }
    settlement.status = "Disputed"
    settlement.dispute = { raisedBy: actorId(req), raisedAt: new Date(), comments }
    settlement.auditHistory.push({ actor: actorId(req), action: "Employee raised settlement query" })
    await settlement.save()
    res.status(200).json({ success: true, message: "Settlement query submitted for HR review" })
  } catch (error) {
    sendError(res, error, "Unable to submit settlement query")
  }
}

const resolveSettlementDispute = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    const settlement = await FinalSettlement.findOne({ offboarding: exit._id })
    if (!settlement || settlement.status !== "Disputed") {
      return res.status(409).json({ success: false, message: "No active settlement dispute was found" })
    }
    const resolution = String(req.body.resolution || "").trim()
    if (resolution.length < 8 || resolution.length > 2000) {
      return res.status(400).json({ success: false, message: "Document the dispute resolution" })
    }
    settlement.status = "Under Verification"
    settlement.dispute.resolution = resolution
    settlement.dispute.resolvedBy = actorId(req)
    settlement.dispute.resolvedAt = new Date()
    settlement.auditHistory.push({ actor: actorId(req), action: "Settlement query resolved", details: resolution })
    await settlement.save()
    res.status(200).json({ success: true, settlement })
  } catch (error) {
    sendError(res, error, "Unable to resolve settlement dispute")
  }
}

const advanceWorkflow = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    const nextStatus = req.body.nextStatus
    if (!canTransition(exit.status, nextStatus)) {
      return res.status(409).json({ success: false, message: "Invalid workflow stage transition" })
    }
    if (nextStatus === "Clearance In Progress" && exit.status !== "Notice Period") {
      return res.status(409).json({ success: false, message: "Clearance can begin only after HR approval" })
    }
    const [clearance, transfer, settlement] = await Promise.all([
      ExitClearance.findOne({ offboarding: exit._id }).lean(),
      require("../models/KnowledgeTransfer").findOne({ offboarding: exit._id }).lean(),
      FinalSettlement.findOne({ offboarding: exit._id }).lean()
    ])
    if (nextStatus === "Settlement Review") {
      const pending = (clearance?.items || []).filter((item) =>
        item.required && !["Cleared", "Not Applicable"].includes(item.status)
      )
      const unfinishedHandover = (transfer?.items || []).filter((item) =>
        !["Completed", "Accepted"].includes(item.status)
      )
      if (pending.length || unfinishedHandover.length) {
        return res.status(409).json({ success: false, message: "Complete required clearances and assigned handover items before settlement review" })
      }
    }
    if (nextStatus === "Exit Ready") {
      const pending = (clearance?.items || []).filter((item) =>
        item.required && !["Cleared", "Not Applicable"].includes(item.status)
      )
      if (pending.length || settlement?.status !== "Completed") {
        return res.status(409).json({ success: false, message: "Complete required clearances and the final settlement before exit readiness" })
      }
    }
    const from = exit.status
    exit.status = nextStatus
    addHistory(exit, req, `HR advanced offboarding from ${from} to ${nextStatus}`)
    await exit.save()
    res.status(200).json({ success: true, record: exit })
  } catch (error) {
    sendError(res, error, "Unable to advance offboarding workflow")
  }
}

const uploadOffboardingFile = async (req, res) => {
  let saved
  let persistedFile
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!exit.active) return res.status(409).json({ success: false, message: "Completed or cancelled offboarding cannot accept additional private files" })
    const category = req.body.category
    const rolesByCategory = {
      "Resignation Letter": ["Employee", "Admin", "HR"],
      "Clearance Evidence": ["Admin", "HR", "Manager"],
      Handover: ["Employee", "Admin", "HR", "Manager"],
      "Asset Return Evidence": ["Admin", "HR"],
      "Settlement Support": ["Admin", "HR"]
    }
    if (!rolesByCategory[category]?.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "You are not authorized to upload this document category" })
    }
    if (req.user.role === "Employee" &&
        (!isEmployeeSelf(req.user, exit) ||
         (category === "Resignation Letter" && !["Draft", "Changes Requested", "Submitted"].includes(exit.status)))) {
      return res.status(403).json({ success: false, message: "This document cannot be added to the offboarding record" })
    }
    if (req.user.role === "Manager" && !isAuthorizedManager(req.user, exit)) {
      return res.status(403).json({ success: false, message: "You are not assigned to this offboarding record" })
    }
    const allowedCategories = Object.keys(rolesByCategory)
    if (!allowedCategories.includes(category)) {
      return res.status(400).json({ success: false, message: "Choose a valid offboarding document category" })
    }
    const relatedItem = req.body.relatedItem && mongoose.isValidObjectId(req.body.relatedItem)
      ? req.body.relatedItem
      : undefined
    if (category === "Clearance Evidence" &&
        !["Admin", "HR"].includes(req.user.role) &&
        !relatedItem) {
      return res.status(400).json({ success: false, message: "Select the clearance item this evidence belongs to" })
    }
    if (category === "Clearance Evidence" && relatedItem) {
      const clearance = await ExitClearance.findOne({ offboarding: exit._id })
      const item = clearance?.items.id(relatedItem)
      if (!item || !canManageClearance(req.user, exit, item)) {
        return res.status(403).json({ success: false, message: "You cannot attach evidence to this clearance item" })
      }
    }
    if (category === "Handover" && relatedItem) {
      const transfer = await require("../models/KnowledgeTransfer").findOne({ offboarding: exit._id })
      if (!transfer?.items.id(relatedItem)) {
        return res.status(404).json({ success: false, message: "Handover item not found" })
      }
    }
    if (category === "Asset Return Evidence") {
      if (!relatedItem || !await AssetAllocation.exists({
        _id: relatedItem,
        employee: exit.employee,
        "exitReturn.offboarding": exit._id
      })) {
        return res.status(400).json({ success: false, message: "Select an asset already recorded as returned for this exit" })
      }
    }
    saved = await saveExitFile(req.file)
    const file = await ExitFile.create({
      offboarding: exit._id,
      employee: exit.employee,
      category,
      ...saved,
      uploadedBy: actorId(req),
      relatedRecord: category === "Clearance Evidence" ? (await ExitClearance.findOne({ offboarding: exit._id }))?._id : undefined,
      relatedItem
    })
    persistedFile = file
    if (category === "Resignation Letter") {
      exit.resignationLetterFile = file._id
      await exit.save()
    } else if (category === "Clearance Evidence" && relatedItem) {
      await ExitClearance.updateOne(
        { offboarding: exit._id, "items._id": relatedItem },
        { $addToSet: { "items.$.evidenceFiles": file._id } }
      )
    } else if (category === "Asset Return Evidence" && relatedItem) {
      await AssetAllocation.updateOne(
        { _id: relatedItem, employee: exit.employee, "exitReturn.offboarding": exit._id },
        { $addToSet: { "exitReturn.evidenceFiles": file._id } }
      )
    } else if (category === "Handover" && relatedItem) {
      const transfer = await require("../models/KnowledgeTransfer").findOne({ offboarding: exit._id })
      const item = transfer?.items.id(relatedItem)
      if (item) {
        item.documentFiles.addToSet(file._id)
        await transfer.save()
      }
    }
    addHistory(exit, req, "Private offboarding document uploaded", category)
    await exit.save()
    res.status(201).json({
      success: true,
      file: {
        id: file._id,
        originalName: file.originalName,
        category: file.category,
        size: file.size,
        createdAt: file.createdAt
      }
    })
  } catch (error) {
    if (saved?.storedName) await removeExitFile(saved.storedName)
    if (persistedFile) await ExitFile.deleteOne({ _id: persistedFile._id })
    sendError(res, error, "Unable to upload private offboarding document")
  }
}

const downloadOffboardingFile = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.fileId)) {
      return res.status(400).json({ success: false, message: "Invalid document identifier" })
    }
    const file = await ExitFile.findOne({ _id: req.params.fileId, active: true })
    if (!file) return res.status(404).json({ success: false, message: "Document not found" })
    const exit = await loadExit(file.offboarding)
    if (!verifyExitAccess(req, res, exit)) return
    const allowed = ["Admin", "HR"].includes(req.user.role) ||
      (isEmployeeSelf(req.user, exit) &&
        ["Resignation Letter", "Handover"].includes(file.category)) ||
      (isAuthorizedManager(req.user, exit) &&
        file.category === "Handover")
    if (!allowed) return res.status(403).json({ success: false, message: "You are not authorized to download this private document" })
    const filePath = getExitFilePath(file.storedName)
    if (!filePath) return res.status(500).json({ success: false, message: "Private document reference is invalid" })
    const content = await fs.readFile(filePath)
    res.set({
      "Content-Type": file.mimeType,
      "Content-Length": String(content.length),
      "Content-Disposition": `attachment; filename="${file.originalName.replace(/["\\\r\n]/g, "_")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff"
    })
    return res.status(200).send(content)
  } catch (error) {
    sendError(res, error, "Unable to download private document")
  }
}

function buildDocumentSnapshot(exit, type, settlement) {
  const snapshot = {
    companyName: "VividNex",
    documentType: type,
    employeeName: exit.employeeSnapshot.name,
    employeeId: exit.employeeSnapshot.employeeId,
    designation: exit.employeeSnapshot.designation,
    department: exit.employeeSnapshot.department,
    joiningDate: exit.employeeSnapshot.joiningDate || null,
    lastWorkingDate: exit.confirmedExitDate || exit.notice.confirmedLastWorkingDate,
    exitType: exit.exitType,
    issueDate: getIndiaDate(),
    generatedAt: new Date().toISOString()
  }
  if (type === "Settlement Statement") {
    if (!settlement || !settlement.employeeVisible) return null
    snapshot.currency = settlement.currency
    snapshot.lineItems = settlement.lineItems.map((item) => ({
      description: item.description,
      kind: item.kind,
      amountPaise: item.amountPaise
    }))
    snapshot.grossEarningsPaise = settlement.grossEarningsPaise
    snapshot.totalDeductionsPaise = settlement.totalDeductionsPaise
    snapshot.netSettlementPaise = settlement.netSettlementPaise
  }
  return snapshot
}

const listExitDocuments = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (req.user.role === "Manager") {
      return res.status(403).json({ success: false, message: "Managers cannot access employee exit documents" })
    }
    const filter = { offboarding: exit._id }
    if (req.user.role === "Employee") filter.status = "Issued"
    let documents = await ExitDocument.find(filter)
      .select("documentType version status approvedAt issuedAt createdAt")
      .sort({ createdAt: -1 })
      .lean()
    if (req.user.role === "Employee") {
      const settlement = await FinalSettlement.findOne({ offboarding: exit._id })
        .select("employeeVisible")
        .lean()
      if (!settlement?.employeeVisible) {
        documents = documents.filter((document) => document.documentType !== "Settlement Statement")
      }
    }
    res.status(200).json({ success: true, documents })
  } catch (error) {
    sendError(res, error, "Unable to load exit documents")
  }
}

const createExitDocument = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    if (!["Exit Ready", "Completed"].includes(exit.status)) {
      return res.status(409).json({ success: false, message: "Exit documents can be drafted only after exit readiness" })
    }
    const documentType = req.body.documentType
    if (!["Experience Letter", "Relieving Letter", "Service Certificate", "Settlement Statement"].includes(documentType)) {
      return res.status(400).json({ success: false, message: "Choose a valid exit document type" })
    }
    const settlement = documentType === "Settlement Statement"
      ? await FinalSettlement.findOne({ offboarding: exit._id })
      : null
    if (documentType === "Settlement Statement" &&
        (!settlement || !["Approved", "Payment Recorded", "Completed"].includes(settlement.status))) {
      return res.status(409).json({ success: false, message: "Only an approved settlement may be included in an exit document" })
    }
    const snapshot = buildDocumentSnapshot(exit, documentType, settlement)
    if (!snapshot) return res.status(409).json({ success: false, message: "Publish the settlement before creating its employee document" })
    const latest = await ExitDocument.findOne({ offboarding: exit._id, documentType }).sort({ version: -1 })
    if (latest?.status === "Draft") latest.status = "Superseded"
    if (latest) await latest.save()
    const document = await ExitDocument.create({
      offboarding: exit._id,
      employee: exit.employee,
      documentType,
      version: (latest?.version || 0) + 1,
      status: "Draft",
      contentSnapshot: snapshot,
      createdBy: actorId(req)
    })
    res.status(201).json({
      success: true,
      document: {
        id: document._id,
        documentType: document.documentType,
        version: document.version,
        status: document.status,
        contentSnapshot: document.contentSnapshot
      }
    })
  } catch (error) {
    sendError(res, error, "Unable to draft exit document")
  }
}

const approveExitDocument = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    if (!mongoose.isValidObjectId(req.params.documentId)) {
      return res.status(400).json({ success: false, message: "Invalid exit document identifier" })
    }
    const document = await ExitDocument.findOne({
      _id: req.params.documentId,
      offboarding: exit._id,
      status: "Draft"
    })
    if (!document) return res.status(404).json({ success: false, message: "Draft exit document not found" })
    if (String(document.createdBy) === String(actorId(req))) {
      return res.status(403).json({ success: false, message: "Document approval must be performed by a different authorized user" })
    }
    document.status = "Approved"
    document.approvedBy = actorId(req)
    document.approvedAt = new Date()
    await document.save()
    res.status(200).json({ success: true, document })
  } catch (error) {
    sendError(res, error, "Unable to approve exit document")
  }
}

const issueExitDocument = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!requireHr(req, res)) return
    if (!mongoose.isValidObjectId(req.params.documentId)) {
      return res.status(400).json({ success: false, message: "Invalid exit document identifier" })
    }
    const document = await ExitDocument.findOne({
      _id: req.params.documentId,
      offboarding: exit._id,
      status: "Approved"
    })
    if (!document) return res.status(404).json({ success: false, message: "Approved exit document not found" })
    if (req.body.confirm !== true) {
      return res.status(400).json({ success: false, message: "Explicitly confirm issuing this official exit document" })
    }
    if (exit.status !== "Completed") {
      return res.status(409).json({ success: false, message: "Official exit documents may be issued only after offboarding is completed" })
    }
    document.status = "Issued"
    document.issuedBy = actorId(req)
    document.issuedAt = new Date()
    document.contentSnapshot.issueDate = getIndiaDate()
    document.contentSnapshot.generatedAt = new Date().toISOString()
    document.markModified("contentSnapshot")
    await document.save()
    addHistory(exit, req, "Approved exit document issued", document.documentType)
    await exit.save()
    res.status(200).json({
      success: true,
      message: "Exit document issued. No email was sent.",
      document: {
        id: document._id,
        documentType: document.documentType,
        version: document.version,
        status: document.status,
        issuedAt: document.issuedAt
      }
    })
  } catch (error) {
    sendError(res, error, "Unable to issue exit document")
  }
}

const getExitDocumentData = async (req, res) => {
  try {
    const exit = await loadExit(req.params.id)
    if (!verifyExitAccess(req, res, exit)) return
    if (!mongoose.isValidObjectId(req.params.documentId)) {
      return res.status(400).json({ success: false, message: "Invalid exit document identifier" })
    }
    const document = await ExitDocument.findOne({
      _id: req.params.documentId,
      offboarding: exit._id,
      status: "Issued"
    }).select("documentType version status contentSnapshot issuedAt")
    if (!document) return res.status(404).json({ success: false, message: "Issued exit document not found" })
    if (req.user.role === "Manager" ||
        (req.user.role === "Employee" &&
         (String(exit.employee) !== String(req.user._id) || document.status !== "Issued"))) {
      return res.status(403).json({ success: false, message: "You are not authorized to download this document" })
    }
    if (req.user.role === "Employee" && document.documentType === "Settlement Statement") {
      const settlement = await FinalSettlement.findOne({ offboarding: exit._id }).select("employeeVisible").lean()
      if (!settlement?.employeeVisible) {
        return res.status(403).json({ success: false, message: "This settlement document is not currently shared with the employee" })
      }
    }
    res.status(200).json({ success: true, document })
  } catch (error) {
    sendError(res, error, "Unable to load exit document")
  }
}

module.exports = {
  advanceWorkflow,
  approveExitDocument,
  approveSettlement,
  completeSettlement,
  createExitDocument,
  downloadOffboardingFile,
  getAssets,
  getClearances,
  getUpcomingInterviews,
  getExitDocumentData,
  getExitInterview,
  getSettlement,
  getSettlementSources,
  issueExitDocument,
  listExitDocuments,
  publishSettlement,
  raiseSettlementDispute,
  recordSettlementPayment,
  resolveSettlementDispute,
  returnAsset,
  scheduleExitInterview,
  submitSettlement,
  updateClearance,
  updateExitInterview,
  updateSettlement,
  uploadOffboardingFile
}
