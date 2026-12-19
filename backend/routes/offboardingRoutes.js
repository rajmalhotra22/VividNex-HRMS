const express = require("express")
const mongoose = require("mongoose")
const User = require("../models/User")
const { authorize, protect } = require("../middleware/authMiddleware")
const { uploadExitFile } = require("../services/offboardingStorage")
const offboarding = require("../controllers/offboardingController")
const details = require("../controllers/offboardingDetailController")

const router = express.Router()

function handleUpload(req, res, next) {
  uploadExitFile(req, res, (error) => {
    if (error) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : error.status || 400
      return res.status(status).json({
        success: false,
        message: status === 413 ? "Document exceeds the 10 MB limit" : error.message
      })
    }
    return next()
  })
}

router.use(protect)
router.use(async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select("name email employeeId role phone department designation joiningDate employmentType profilePhoto isActive isDeleted accountActivated")
    if (!user || !user.isActive || user.isDeleted || !user.accountActivated) {
      return res.status(403).json({ success: false, message: "Account unavailable" })
    }
    req.user = user
    return next()
  } catch (error) {
    console.error("Offboarding authentication context error:", error.name)
    return res.status(500).json({ success: false, message: "Unable to verify your account" })
  }
})

router.get("/dashboard", authorize("Admin", "HR", "Manager", "Employee"), offboarding.getDashboard)
router.get("/options", authorize("Admin", "HR"), offboarding.getOptions)
router.get("/configuration", authorize("Admin", "HR"), offboarding.getConfiguration)
router.put("/configuration", authorize("Admin", "HR"), offboarding.updateConfiguration)
router.get("/reports", authorize("Admin", "HR", "Manager"), offboarding.getReports)
router.get("/alumni", authorize("Admin", "HR"), offboarding.getAlumni)
router.get("/me", authorize("Employee"), offboarding.getMyOffboarding)
router.get("/files/:fileId", authorize("Admin", "HR", "Manager", "Employee"), details.downloadOffboardingFile)
router.get("/interviews/upcoming", authorize("Admin", "HR", "Manager", "Employee"), details.getUpcomingInterviews)

router.get("/:id/notice-progress", authorize("Admin", "HR", "Manager", "Employee"), offboarding.getNoticeProgress)
router.get("/:id/clearances", authorize("Admin", "HR", "Manager", "Employee"), details.getClearances)
router.patch("/:id/clearances/:itemId", authorize("Admin", "HR", "Manager"), details.updateClearance)
router.get("/:id/assets", authorize("Admin", "HR", "Manager", "Employee"), details.getAssets)
router.post("/:id/assets/:assetId/return", authorize("Admin", "HR"), details.returnAsset)
router.get("/:id/handover/options", authorize("Admin", "HR", "Manager", "Employee"), offboarding.getHandoverOptions)

router.get("/:id/handover", authorize("Admin", "HR", "Manager", "Employee"), async (req, res) => {
  try {
    const KnowledgeTransfer = require("../models/KnowledgeTransfer")
    const Offboarding = require("../models/Offboarding")
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid offboarding identifier" })
    }
    const exit = await Offboarding.findById(req.params.id)
    if (!exit) return res.status(404).json({ success: false, message: "Offboarding record not found" })
    if (req.user.role === "Employee" && String(exit.employee) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "You cannot access this handover" })
    }
    if (req.user.role === "Manager" && String(exit.reportingManager) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "You are not assigned to this offboarding record" })
    }
    const transfer = await KnowledgeTransfer.findOne({ offboarding: exit._id })
    if (!transfer) return res.status(200).json({ success: true, transfer: null })
    const result = transfer.toObject()
    if (req.user.role === "Employee") {
      result.items = result.items.map((item) => {
        const safe = { ...item }
        delete safe.taskReassignments
        return safe
      })
    }
    res.status(200).json({ success: true, transfer: result })
  } catch (error) {
    console.error("Offboarding handover retrieval error:", error.name)
    res.status(500).json({ success: false, message: "Unable to load knowledge transfer" })
  }
})
router.post("/:id/handover", authorize("Admin", "HR", "Manager", "Employee"), offboarding.createHandoverItem)
router.patch("/:id/handover/:itemId", authorize("Admin", "HR", "Manager", "Employee"), offboarding.updateHandoverItem)
router.post("/:id/handover/reassign-task", authorize("Admin", "HR", "Manager"), offboarding.reassignHandoverTask)

router.get("/:id/interview", authorize("Admin", "HR", "Manager", "Employee"), details.getExitInterview)
router.put("/:id/interview/schedule", authorize("Admin", "HR"), details.scheduleExitInterview)
router.patch("/:id/interview", authorize("Admin", "HR", "Employee"), details.updateExitInterview)

router.get("/:id/settlement", authorize("Admin", "HR", "Manager", "Employee"), details.getSettlement)
router.get("/:id/settlement/sources", authorize("Admin", "HR"), details.getSettlementSources)
router.put("/:id/settlement", authorize("Admin", "HR"), details.updateSettlement)
router.post("/:id/settlement/submit", authorize("Admin", "HR"), details.submitSettlement)
router.post("/:id/settlement/approve", authorize("Admin", "HR"), details.approveSettlement)
router.post("/:id/settlement/payment-record", authorize("Admin", "HR"), details.recordSettlementPayment)
router.post("/:id/settlement/complete", authorize("Admin", "HR"), details.completeSettlement)
router.patch("/:id/settlement/visibility", authorize("Admin", "HR"), details.publishSettlement)
router.post("/:id/settlement/dispute", authorize("Employee"), details.raiseSettlementDispute)
router.post("/:id/settlement/dispute/resolve", authorize("Admin", "HR"), details.resolveSettlementDispute)
router.post("/:id/workflow/advance", authorize("Admin", "HR"), details.advanceWorkflow)

router.post("/:id/files", authorize("Admin", "HR", "Manager", "Employee"), handleUpload, details.uploadOffboardingFile)
router.get("/:id/documents", authorize("Admin", "HR", "Employee", "Manager"), details.listExitDocuments)
router.post("/:id/documents", authorize("Admin", "HR"), details.createExitDocument)
router.post("/:id/documents/:documentId/approve", authorize("Admin", "HR"), details.approveExitDocument)
router.post("/:id/documents/:documentId/issue", authorize("Admin", "HR"), details.issueExitDocument)
router.get("/:id/documents/:documentId/data", authorize("Admin", "HR", "Employee", "Manager"), details.getExitDocumentData)

router.get("/", authorize("Admin", "HR", "Manager"), offboarding.listOffboardings)
router.post("/", authorize("Admin", "HR", "Employee"), offboarding.createOffboarding)
router.get("/:id", authorize("Admin", "HR", "Manager", "Employee"), offboarding.getOffboarding)
router.patch("/:id", authorize("Employee"), offboarding.updateDraft)
router.post("/:id/submit", authorize("Admin", "HR", "Employee"), offboarding.submitOffboarding)
router.post("/:id/cancel", authorize("Admin", "HR", "Employee"), offboarding.cancelDraft)
router.post("/:id/manager-review", authorize("Manager"), offboarding.managerReview)
router.post("/:id/hr-review", authorize("Admin", "HR"), offboarding.hrReview)
router.post("/:id/withdrawal", authorize("Employee"), offboarding.requestWithdrawal)
router.post("/:id/withdrawal/decision", authorize("Admin", "HR"), offboarding.decideWithdrawal)
router.post("/:id/early-release", authorize("Employee"), offboarding.requestEarlyRelease)
router.post("/:id/early-release/decision", authorize("Admin", "HR"), offboarding.decideEarlyRelease)
router.post("/:id/buyout", authorize("Employee"), offboarding.requestNoticeBuyout)
router.post("/:id/buyout/decision", authorize("Admin", "HR"), offboarding.decideNoticeBuyout)
router.patch("/:id/confirmed-exit-date", authorize("Admin", "HR"), offboarding.updateConfirmedExitDate)
router.patch("/:id/rehire-eligibility", authorize("Admin", "HR"), offboarding.updateRehireEligibility)
router.post("/:id/deactivate", authorize("Admin", "HR"), offboarding.deactivateEmployeeAccount)

module.exports = router
