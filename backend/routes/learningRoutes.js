const express = require("express")
const User = require("../models/User")
const { protect, authorize } = require("../middleware/authMiddleware")
const learning = require("../controllers/learningController")
const { uploadLearningFile } = require("../services/learningStorage")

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
    if (!user) return res.status(403).json({ success: false, message: "Account unavailable" })
    req.user = user
    next()
  } catch (error) {
    console.error("Learning user verification failed:", error.name)
    res.status(500).json({ success: false, message: "Unable to verify user" })
  }
})

function handleUpload(required) {
  return (req, res, next) => {
    uploadLearningFile(req, res, (error) => {
      if (error) {
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400
        return res.status(status).json({ success: false, message: error.message })
      }
      if (required && !req.file) {
        return res.status(400).json({ success: false, message: "Choose a file to upload" })
      }
      next()
    })
  }
}

router.get("/overview", learning.getOverview)
router.get("/courses", learning.getCourses)
router.post("/courses", authorize("Admin", "HR"), learning.createCourse)
router.post("/courses/:id/resources", authorize("Admin", "HR"), handleUpload(true), learning.uploadCourseResource)
router.get("/courses/:id/thumbnail", learning.getCourseThumbnail)
router.get("/courses/:id/resources/:key", learning.downloadCourseResource)
router.get("/courses/:id", learning.getCourse)
router.put("/courses/:id", authorize("Admin", "HR"), learning.updateCourse)
router.patch("/courses/:id/status", authorize("Admin", "HR"), learning.changeCourseStatus)
router.post("/courses/:id/duplicate", authorize("Admin", "HR"), learning.duplicateCourse)
router.post("/courses/:courseId/enroll", learning.enrollCourse)
router.post("/courses/:courseId/assign", authorize("Admin", "HR", "Manager"), learning.assignCourse)
router.get("/courses/:id/feedback", learning.getCourseFeedback)
router.post("/courses/:id/feedback", learning.submitCourseFeedback)

router.get("/enrollments", learning.getEnrollments)
router.patch("/enrollments/:id/decision", authorize("Admin", "HR", "Manager"), learning.decideEnrollment)
router.patch("/enrollments/:id/withdraw", learning.withdrawEnrollment)
router.patch("/enrollments/:id/progress", learning.updateLessonProgress)
router.post("/enrollments/:id/lessons/:lessonId/quiz/start", learning.startQuiz)
router.get("/enrollments/:id/lessons/:lessonId/attempts", learning.getQuizAttempts)
router.post("/enrollments/:id/lessons/:lessonId/assignment", handleUpload(false), learning.submitAssignment)
router.patch("/quiz-attempts/:attemptId", learning.saveQuizAnswers)
router.post("/quiz-attempts/:attemptId/submit", learning.submitQuiz)
router.get("/quiz-attempts/pending", authorize("Admin", "HR", "Manager"), learning.getPendingQuizAttempts)
router.patch("/quiz-attempts/:attemptId/grade", authorize("Admin", "HR", "Manager"), learning.gradeQuizAttempt)
router.get("/assignments", learning.getAssignmentSubmissions)
router.get("/assignments/:id/revisions/:revisionId/file", learning.downloadAssignmentRevision)
router.patch("/assignments/:id/grade", authorize("Admin", "HR", "Manager"), learning.gradeAssignment)

router.get("/paths", learning.getLearningPaths)
router.post("/paths", authorize("Admin", "HR"), learning.createLearningPath)
router.put("/paths/:id", authorize("Admin", "HR"), learning.updateLearningPath)
router.patch("/paths/:id/archive", authorize("Admin", "HR"), learning.archiveLearningPath)
router.post("/paths/:id/assign", authorize("Admin", "HR", "Manager"), learning.assignLearningPath)

router.get("/recommendations", learning.getRecommendations)
router.get("/profile/preferences", learning.getLearningProfile)
router.put("/profile/preferences", learning.updateLearningProfile)
router.get("/skills", learning.getSkillsDevelopment)
router.post("/skills/verify", authorize("Admin", "HR", "Manager"), learning.verifySkill)

router.get("/sessions", learning.getSessions)
router.post("/sessions", authorize("Admin", "HR", "Manager"), learning.createSession)
router.patch("/sessions/:id", authorize("Admin", "HR"), learning.updateSession)
router.post("/sessions/:id/rsvp", learning.rsvpSession)
router.patch("/sessions/:id/attendance", authorize("Admin", "HR", "Manager"), learning.updateSessionAttendance)
router.post("/sessions/:id/feedback", learning.submitSessionFeedback)

router.get("/certificates", learning.getCertificates)
router.patch("/certificates/:id/renew", authorize("Admin", "HR"), learning.renewCertificate)
router.patch("/certificates/:id/revoke", authorize("Admin", "HR"), learning.revokeCertificate)
router.get("/team", authorize("Admin", "HR", "Manager"), learning.getTeamLearning)
router.get("/reports", learning.getReports)

module.exports = router
