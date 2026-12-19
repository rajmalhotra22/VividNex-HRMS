const express = require("express")
const User = require("../models/User")
const { protect, authorize } = require("../middleware/authMiddleware")
const performance = require("../controllers/performanceController")
const talent = require("../controllers/performanceTalentController")

const router = express.Router()

router.use(protect)

router.use(async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id
    const user = await User.findOne({
      _id: userId,
      isActive: true,
      isDeleted: { $ne: true },
      accountActivated: true
    }).select("name email employeeId role department designation profilePhoto isActive isDeleted accountActivated")
    if (!user) {
      return res.status(403).json({ success: false, message: "Account unavailable" })
    }
    req.user = user
    next()
  } catch (error) {
    console.error("Performance user verification failed:", error.name)
    res.status(500).json({ success: false, message: "Unable to verify user" })
  }
})

router.get("/dashboard", performance.getDashboard)
router.get("/analytics", performance.getAnalytics)
router.get("/report", performance.getReport)
router.get("/employees", performance.getEmployees)
router.get("/feedback/peers", authorize("Manager", "Employee"), performance.getFeedbackPeers)

router.get("/cycles", performance.getCycles)
router.post("/cycles", authorize("Admin", "HR"), performance.createCycle)
router.patch("/cycles/:id/status", authorize("Admin", "HR"), performance.changeCycleStatus)

router.get("/goals", performance.getGoals)
router.post("/goals", authorize("Admin", "HR", "Manager", "Employee"), performance.createGoal)
router.put("/goals/:id", authorize("Admin", "HR", "Manager", "Employee"), performance.updateGoal)

router.get("/reviews", performance.getReviews)
router.post("/reviews", authorize("Admin", "HR", "Manager", "Employee"), performance.createReview)
router.put("/reviews/:id", authorize("Admin", "HR", "Manager", "Employee"), performance.updateReview)
router.post("/reviews/:id/submit", authorize("Admin", "HR", "Manager", "Employee"), performance.submitReview)
router.post("/reviews/:id/finalize", authorize("Admin", "HR"), performance.finalizeReview)
router.post("/reviews/:id/reopen", authorize("Admin", "HR"), performance.reopenReview)

router.post("/feedback", authorize("Manager", "Employee"), performance.submitFeedback)
router.get("/feedback/:employeeId/:cycleId", performance.getFeedbackSummary)

router.get("/appraisals", authorize("Admin", "HR", "Manager"), performance.getAppraisals)
router.post("/appraisals", authorize("Admin", "HR", "Manager"), performance.createAppraisal)
router.patch("/appraisals/:id/decision", authorize("Admin", "HR"), performance.decideAppraisal)

router.get("/check-ins", performance.getCheckIns)
router.post("/check-ins", authorize("Admin", "HR", "Manager", "Employee"), performance.createCheckIn)
router.patch("/check-ins/:id", authorize("Admin", "HR", "Manager", "Employee"), performance.updateCheckIn)
router.post(
  "/check-ins/:id/actions/:actionId/task",
  authorize("Admin", "HR", "Manager"),
  performance.createActionTask
)

router.get("/competencies", talent.getCompetencies)
router.post("/competencies", authorize("Admin", "HR"), talent.createCompetency)
router.get("/skills", talent.getSkills)
router.put("/skills", authorize("Admin", "HR", "Manager", "Employee"), talent.saveSkill)

router.get("/improvement-plans", talent.getImprovementPlans)
router.post("/improvement-plans", authorize("Admin", "HR", "Manager"), talent.createImprovementPlan)
router.patch("/improvement-plans/:id", authorize("Admin", "HR", "Manager"), talent.changeImprovementPlan)

router.get("/succession-plans", authorize("Admin", "HR", "Manager"), talent.getSuccessionPlans)
router.post("/succession-plans", authorize("Admin", "HR", "Manager"), talent.saveSuccessionPlan)
router.put("/succession-plans/:id", authorize("Admin", "HR", "Manager"), talent.saveSuccessionPlan)

module.exports = router
