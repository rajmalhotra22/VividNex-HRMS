const express = require("express")
const User = require("../models/User")
const { authorize, protect } = require("../middleware/authMiddleware")
const {
  uploadDocumentFiles,
  uploadDocumentVersion
} = require("../services/documentStorage")
const documents = require("../controllers/documentController")

const router = express.Router()

function handleUpload(middleware) {
  return (req, res, next) => {
    middleware(req, res, (error) => {
      if (error) {
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : error.status || 400
        return res.status(status).json({
          success: false,
          message: status === 413 ? "Document exceeds the 15 MB per-file limit" : error.message
        })
      }
      return next()
    })
  }
}

router.use(protect)
router.use(async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select("name email employeeId role department designation joiningDate isActive isDeleted accountActivated")
    if (!user || !user.isActive || user.isDeleted || !user.accountActivated) {
      return res.status(403).json({ success: false, message: "Account unavailable" })
    }
    req.user = user
    return next()
  } catch (error) {
    console.error("Document authentication context error:", error.name)
    return res.status(500).json({ success: false, message: "Unable to verify your account" })
  }
})

router.get("/options", authorize("Admin", "HR", "Manager"), documents.getOptions)
router.get("/folders", authorize("Admin", "HR", "Manager", "Employee"), documents.getFolders)
router.get("/overview", authorize("Admin", "HR", "Manager", "Employee"), documents.getStorageOverview)
router.get("/retention", authorize("Admin", "HR"), documents.getRetentionPolicies)
router.put("/retention/:category", authorize("Admin", "HR"), documents.updateRetentionPolicy)
router.get("/requirements/me", authorize("Admin", "HR", "Manager", "Employee"), documents.getMyDocumentRequirements)
router.get("/requirements/compliance", authorize("Admin", "HR", "Manager"), documents.getDocumentRequirementCompliance)
router.get("/requirements", authorize("Admin", "HR"), documents.getDocumentRequirements)
router.put("/requirements/:category", authorize("Admin", "HR"), documents.saveDocumentRequirement)

router.get("/", authorize("Admin", "HR", "Manager", "Employee"), documents.listDocuments)
router.post("/", authorize("Admin", "HR", "Manager", "Employee"), handleUpload(uploadDocumentFiles), documents.uploadDocuments)
router.get("/:id", authorize("Admin", "HR", "Manager", "Employee"), documents.getDocument)
router.put("/:id", authorize("Admin", "HR", "Manager", "Employee"), documents.updateDocument)
router.post("/:id/versions", authorize("Admin", "HR", "Manager", "Employee"), handleUpload(uploadDocumentVersion), documents.addVersion)
router.get("/:id/preview", authorize("Admin", "HR", "Manager", "Employee"), documents.previewDocument)
router.get("/:id/download", authorize("Admin", "HR", "Manager", "Employee"), documents.downloadDocument)
router.get("/:id/history", authorize("Admin", "HR"), documents.getDocumentHistory)
router.patch("/:id/star", authorize("Admin", "HR", "Manager", "Employee"), documents.toggleStar)
router.patch("/:id/verify", authorize("Admin", "HR"), documents.verifyDocument)
router.patch("/:id/hold",authorize("Admin"),documents.holdDocument)
router.patch("/:id/archive", authorize("Admin", "HR"), documents.archiveDocument)

module.exports = router
