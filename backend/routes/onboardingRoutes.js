const express = require("express")
const User = require("../models/User")
const { protect, authorize } = require("../middleware/authMiddleware")
const { uploadOnboardingFile } = require("../services/onboardingStorage")
const onboarding = require("../controllers/onboardingController")
const people = require("../controllers/onboardingPeopleController")
const config = require("../controllers/onboardingConfigController")

const router = express.Router()

function handleUpload(req, res, next) {
  uploadOnboardingFile(req, res, (error) => {
    if (error) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : error.status || 400
      return res.status(status).json({
        success: false,
        message: status === 413 ? "Document exceeds the 15 MB limit" : error.message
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
    console.error("Onboarding authentication context error:", error.name)
    return res.status(500).json({ success: false, message: "Unable to verify your account" })
  }
})

router.get("/overview", authorize("Admin", "HR", "Manager"), onboarding.getOverview)
router.get("/reports", authorize("Admin", "HR", "Manager"), onboarding.getReports)
router.get("/options", authorize("Admin", "HR"), onboarding.getOptions)
router.get("/me", authorize("Employee"), onboarding.getMyOnboarding)
router.get("/me/documents", authorize("Employee"), people.getDocuments)
router.get("/me/bank-details", authorize("Employee"), people.getBankDetails)
router.post("/me/bank-details", authorize("Employee"), handleUpload, people.submitBankDetails)
router.get("/me/letters", authorize("Employee"), people.getGeneratedDocuments)

router.get("/templates", authorize("Admin", "HR"), config.getTemplates)
router.post("/templates", authorize("Admin", "HR"), config.createTemplate)
router.put("/templates/:id", authorize("Admin", "HR"), config.updateTemplate)
router.patch("/templates/:id/status", authorize("Admin", "HR"), config.changeTemplateStatus)

router.get("/policies/acknowledgements", authorize("Admin", "HR"), people.getPolicyAcknowledgements)
router.get("/policies", authorize("Admin", "HR", "Employee"), people.getPolicies)
router.post("/policies", authorize("Admin", "HR"), handleUpload, people.createPolicy)
router.post("/policies/:policyId/versions", authorize("Admin", "HR"), handleUpload, people.addPolicyVersion)
router.patch("/policies/:policyId", authorize("Admin", "HR"), people.updatePolicy)
router.get("/policies/:policyId/versions/:version/download", authorize("Admin", "HR", "Employee"), people.downloadPolicyAttachment)
router.post("/policies/:policyId/acknowledge", authorize("Employee"), people.acknowledgePolicy)

router.get("/assets", authorize("Admin", "HR", "Employee"), people.getAssets)
router.post("/assets", authorize("Admin", "HR"), people.createAssetAllocation)
router.patch("/assets/:assetId/status", authorize("Admin", "HR"), people.changeAssetStatus)
router.post("/assets/:assetId/acknowledge", authorize("Employee"), people.acknowledgeAsset)

router.get("/probation", authorize("Admin", "HR", "Manager", "Employee"), people.getProbation)
router.patch("/probation/:id/feedback", authorize("Manager", "Employee"), people.submitProbationFeedback)
router.post("/probation/:id/decision", authorize("Admin", "HR"), people.decideProbation)

router.get("/meetings", authorize("Admin", "HR", "Manager", "Employee"), onboarding.getMeetings)
router.post("/meetings", authorize("Admin", "HR", "Manager"), onboarding.createMeeting)
router.patch("/meetings/:meetingId", authorize("Admin", "HR", "Manager"), onboarding.updateMeeting)

router.get("/documents/:documentId/versions/:version/download", authorize("Admin", "HR", "Employee"), people.downloadDocument)
router.patch("/documents/:documentId/verify", authorize("Admin", "HR"), people.verifyDocument)

router.get("/", authorize("Admin", "HR", "Manager"), onboarding.getOnboardings)
router.post("/", authorize("Admin", "HR"), onboarding.createOnboarding)
router.get("/:id", authorize("Admin", "HR", "Manager", "Employee"), onboarding.getOnboarding)
router.patch("/:id/profile", authorize("Employee"), onboarding.saveProfile)
router.post("/:id/submit", authorize("Employee"), onboarding.submitProfile)
router.patch("/:id/status", authorize("Admin", "HR"), onboarding.changeStatus)
router.patch("/:id/assignments", authorize("Admin", "HR"), onboarding.updateAssignments)
router.post("/:id/goals", authorize("Admin", "HR", "Manager"), onboarding.addInitialGoal)
router.patch("/:id/goals/:goalId", authorize("Admin", "HR", "Manager", "Employee"), onboarding.updateInitialGoal)
router.post("/:id/manager-feedback", authorize("Admin", "HR", "Manager"), onboarding.submitManagerFeedback)
router.get("/:id/documents", authorize("Admin", "HR", "Employee"), people.getDocuments)
router.post("/:id/documents", authorize("Admin", "HR", "Employee"), handleUpload, people.uploadDocument)
router.get("/:id/bank-details", authorize("Admin", "HR", "Employee", "Manager"), people.getBankDetails)
router.post("/:id/bank-details", authorize("Admin", "HR", "Employee", "Manager"), handleUpload, people.submitBankDetails)
router.patch("/:id/bank-details/verify", authorize("Admin", "HR"), people.verifyBankDetails)
router.get("/:id/checklist", authorize("Admin", "HR", "Manager", "Employee"), onboarding.getOnboarding)
router.patch("/:id/checklist/:taskId", authorize("Admin", "HR", "Manager", "Employee"), onboarding.updateChecklistTask)
router.post("/:id/checklist/:taskId/link-task", authorize("Admin", "HR", "Manager"), onboarding.createTaskFromChecklist)
router.get("/:id/activity", authorize("Admin", "HR", "Manager", "Employee"), onboarding.getTimeline)
router.get("/:id/letters", authorize("Admin", "HR", "Employee"), people.getGeneratedDocuments)
router.post("/:id/letters", authorize("Admin", "HR"), people.issueGeneratedDocument)

module.exports = router
