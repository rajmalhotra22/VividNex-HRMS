const express = require("express")
const router = express.Router()

const controller = require("../controllers/recruitmentController")
const { protect, authorize } = require("../middleware/authMiddleware")
const uploadResume = require("../middleware/recruitmentUpload")
const uploadPhoto = require("../middleware/recruitmentPhotoUpload")

router.use(protect)

router.post("/parse", authorize("Admin", "HR"), require("express-rate-limit").rateLimit({limit:10,windowMs:60000}), uploadResume, async (req,res) => {
  if (!req.file) return res.status(400).json({message:"Choose a PDF or DOCX resume"})
  if(req.body.job && !require("mongoose").isObjectIdOrHexString(req.body.job))return res.status(400).json({message:"Invalid job"})
  const job = req.body.job ? await require("../models/JobOpening").findById(req.body.job).select("requiredSkills") : null
  try {
    if(req.body.job && !job)return res.status(404).json({message:"Job unavailable"})
    const skills=job?.requiredSkills||[]
    const provider=require("../services/aiProvider")
    const aiAvailable=provider.configured() && skills.length>0
    const aliases=aiAvailable && req.body.aliases==="true" ? await provider.aliases(skills) : []
    const result=await require("../services/resume").parse(req.file,skills,aliases)
    res.json({...result,aiAvailable,mode:aliases.length?"AI spelling suggestions · local evidence":"Local extraction · non-AI"})
  } catch {
    res.status(422).json({message:"Unable to extract text. Use a text PDF up to 30 pages or DOCX, or enter details manually."})
  }
})

router.get("/overview", authorize("Admin", "HR"), controller.getOverview)
router.get("/departments", controller.getDepartments)
router.get("/managers", authorize("Admin", "HR"), controller.getManagers)
router.get("/interviewers", authorize("Admin", "HR", "Manager"), controller.getInterviewerList)

router.get("/jobs", controller.getJobs)
router.post("/jobs", authorize("Admin", "HR"), controller.createJob)
router.get("/jobs/:id", controller.getJob)
router.put("/jobs/:id", authorize("Admin", "HR"), controller.updateJob)
router.post("/jobs/:id/submit", authorize("Admin", "HR"), controller.submitJob)
router.post("/jobs/:id/manager-decision", authorize("Manager"), controller.managerJobDecision)
router.post("/jobs/:id/approval", authorize("Admin", "HR"), controller.approveJob)
router.patch("/jobs/:id/state", authorize("Admin", "HR"), controller.changeJobState)

router.get("/applications/my", authorize("Employee"), controller.getMyApplications)
router.get("/candidates", authorize("Admin", "HR", "Manager", "Employee"), controller.getCandidates)
router.post("/candidates", authorize("Admin", "HR"), uploadResume, controller.addCandidate)
router.get("/candidates/:id", authorize("Admin", "HR", "Manager", "Employee"), controller.getCandidate)
router.put("/candidate-profiles/:id", authorize("Admin", "HR"), uploadResume, controller.updateCandidate)
router.post("/candidate-profiles/:id/photo", authorize("Admin", "HR"), uploadPhoto, controller.uploadCandidatePhoto)
router.get("/candidates/:id/resume", authorize("Admin", "HR", "Manager", "Employee"), controller.downloadResume)
router.patch("/candidates/:id/status", authorize("Admin", "HR", "Manager"), controller.updateApplicationStatus)
router.put("/candidates/:id/notes", authorize("Admin", "HR"), controller.updateApplicationNotes)
router.post("/candidates/:id/comments", authorize("Admin", "HR", "Manager"), controller.addApplicationComment)

router.get("/interviews", authorize("Admin", "HR", "Manager"), controller.getInterviews)
router.post("/interviews", authorize("Admin", "HR"), controller.scheduleInterview)
router.patch("/interviews/:id", authorize("Admin", "HR"), controller.updateInterview)
router.put("/interviews/:id/feedback", authorize("Admin", "HR", "Manager"), controller.submitInterviewFeedback)

router.get("/offers", authorize("Admin", "HR"), controller.getOffers)
router.get("/offers/manager", authorize("Manager"), controller.getManagerOffers)
router.post("/offers", authorize("Admin", "HR"), controller.createOffer)
router.post("/offers/:id/manager-decision", authorize("Manager"), controller.managerOfferDecision)
router.post("/offers/:id/resubmit", authorize("Admin", "HR"), controller.resubmitOffer)
router.post("/offers/:id/approval", authorize("Admin", "HR"), controller.decideOffer)
router.post("/offers/:id/response", authorize("Admin", "HR"), controller.recordOfferResponse)
router.post("/offers/:id/convert", authorize("Admin", "HR"), controller.convertCandidate)

module.exports = router
