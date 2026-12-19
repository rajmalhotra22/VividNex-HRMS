const express = require("express")
const dotenv = require("dotenv")
const cors = require("cors")
const cookieParser = require("cookie-parser")
const helmet = require("helmet")

if (require.main === module) dotenv.config({ quiet: true })

const connectDB = require("./config/database")

// Routes

const authRoutes = require("./routes/authRoutes")

const employeeRoutes = require("./routes/employeeRoutes")

const activationRoutes = require("./routes/activationRoutes")

const profileRoutes = require("./routes/profileRoutes")

const departmentRoutes = require("./routes/departmentRoutes")

const adminRoutes = require("./routes/adminRoutes")

const attendanceRoutes = require("./routes/attendanceRoutes")

const leaveRoutes = require("./routes/leaveRoutes")

const payrollRoutes = require("./routes/payrollRoutes")

const taskRoutes = require("./routes/taskRoutes")

const recruitmentRoutes = require("./routes/recruitmentRoutes")

const performanceRoutes = require("./routes/performanceRoutes")

const learningRoutes = require("./routes/learningRoutes")

const learningPublicRoutes = require("./routes/learningPublicRoutes")

const onboardingRoutes = require("./routes/onboardingRoutes")

const offboardingRoutes = require("./routes/offboardingRoutes")

const documentRoutes = require("./routes/documentRoutes")

// Models

const Attendance = require("./models/Attendance")

const Leave = require("./models/Leave")

const Payroll = require("./models/Payroll")

const Task = require("./models/Task")

const JobOpening = require("./models/JobOpening")

const Candidate = require("./models/Candidate")

const RecruitmentApplication = require("./models/RecruitmentApplication")

const RecruitmentInterview = require("./models/RecruitmentInterview")

const RecruitmentOffer = require("./models/RecruitmentOffer")

const PerformanceCycle = require("./models/PerformanceCycle")

const PerformanceGoal = require("./models/PerformanceGoal")

const PerformanceReview = require("./models/PerformanceReview")

const PerformanceFeedback = require("./models/PerformanceFeedback")

const PerformanceCheckIn = require("./models/PerformanceCheckIn")

const PerformanceCompetency = require("./models/PerformanceCompetency")

const PerformanceSkill = require("./models/PerformanceSkill")

const PerformanceAppraisal = require("./models/PerformanceAppraisal")

const PerformancePlan = require("./models/PerformancePlan")

const PerformanceSuccessionPlan = require("./models/PerformanceSuccessionPlan")

const LearningCourse = require("./models/LearningCourse")

const LearningEnrollment = require("./models/LearningEnrollment")

const LearningQuizAttempt = require("./models/LearningQuizAttempt")

const LearningAssignmentSubmission = require("./models/LearningAssignmentSubmission")

const LearningCertificate = require("./models/LearningCertificate")

const LearningPath = require("./models/LearningPath")

const LearningPathAssignment = require("./models/LearningPathAssignment")

const LearningSession = require("./models/LearningSession")

const LearningFeedback = require("./models/LearningFeedback")

const LearningProfile = require("./models/LearningProfile")

const Onboarding = require("./models/Onboarding")

const OnboardingTemplate = require("./models/OnboardingTemplate")

const OnboardingChecklist = require("./models/OnboardingChecklist")

const EmployeeDocument = require("./models/EmployeeDocument")

const EmployeeBankDetails = require("./models/EmployeeBankDetails")

const AssetAllocation = require("./models/AssetAllocation")

const CompanyPolicy = require("./models/CompanyPolicy")

const PolicyAcknowledgement = require("./models/PolicyAcknowledgement")

const ProbationReview = require("./models/ProbationReview")

const OnboardingGeneratedDocument = require("./models/OnboardingGeneratedDocument")

const OnboardingMeeting = require("./models/OnboardingMeeting")

const Offboarding = require("./models/Offboarding")

const OffboardingConfig = require("./models/OffboardingConfig")

const ExitClearance = require("./models/ExitClearance")

const KnowledgeTransfer = require("./models/KnowledgeTransfer")

const ExitInterview = require("./models/ExitInterview")

const FinalSettlement = require("./models/FinalSettlement")

const ExitDocument = require("./models/ExitDocument")

const ExitFile = require("./models/ExitFile")

const ManagedDocument = require("./models/ManagedDocument")

const DocumentRetentionPolicy = require("./models/DocumentRetentionPolicy")

const DocumentRequirement = require("./models/DocumentRequirement")

const mongoose = require("mongoose")
const app = express()
let draining = false
if (process.env.TRUST_PROXY_HOPS) app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS))
app.get("/health", (req,res) => res.json({status:"ok"}))
app.get("/ready", (req,res) => {
  const ready = !draining && mongoose.connection.readyState === 1
  res.status(ready ? 200 : 503).json({ready})
})

// Security Middleware

app.use(helmet())

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
  exposedHeaders: ["Retry-After"]
}))

app.use(express.json())

app.use(express.urlencoded({
  extended: true
}))

app.use(cookieParser())

app.use("/api", require("./middleware/activity").activity)
app.use("/api", (req,res,next) => {
  const origin = req.get("Origin")
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const allowed = process.env.CLIENT_URL || "http://localhost:5173"
    if ((origin && origin !== allowed) || (!origin && process.env.COOKIE_SAME_SITE === "none"))
      return res.sendStatus(403)
  }
  next()
})

// v1 and the existing client share exactly the same handlers and permission checks.
app.use((req,res,next) => {
  if (req.url.startsWith("/api/v1/")) req.url = "/api/" + req.url.slice(8)
  next()
})

// API Routes

app.use("/api/auth", authRoutes)

app.use("/api/employees", employeeRoutes)

app.use("/api/account", activationRoutes)

app.use("/api/profile", profileRoutes)

app.use("/api/departments", departmentRoutes)

app.use("/api/admin", adminRoutes)

app.use("/api/attendance", attendanceRoutes)

app.use("/api/leaves", leaveRoutes)

app.use("/api/payroll", payrollRoutes)

app.use("/api/tasks", taskRoutes)

app.use("/api/recruitment", recruitmentRoutes)

app.use("/api/performance", performanceRoutes)

app.use("/api/learning/public", learningPublicRoutes)

app.use("/api/learning", learningRoutes)

app.use("/api/onboarding", onboardingRoutes)

app.use("/api/offboarding", offboardingRoutes)

app.use("/api/documents", documentRoutes)

app.use("/api/notifications", require("./routes/notificationsRoutes"))

app.use("/api/reports", require("./routes/reportsRoutes"))

app.use("/api/helpdesk", require("./routes/helpdeskRoutes"))

app.use("/api/expenses", require("./routes/expensesRoutes"))

app.use("/api/rosters", require("./routes/rostersRoutes"))

app.use("/api/engagement", require("./routes/engagementRoutes"))

app.use("/api/assets", require("./routes/assetsRoutes"))

app.use("/api/organization", require("./routes/organizationRoutes"))

app.use("/api/calendar", require("./routes/calendarRoutes"))

app.use("/api/corrections", require("./routes/correctionsRoutes"))

app.use("/api/policies", require("./routes/policiesRoutes"))

app.use("/api/assistant", require("./routes/assistantRoutes"))

app.use("/api/workflows", require("./routes/workflowsRoutes"))

app.use("/api/trends", require("./routes/trendsRoutes"))

app.use("/api/privacy", require("./routes/privacyRoutes"))

app.use("/api/integrations", require("./routes/integrationsRoutes"))

// Home Route

app.get("/", (req, res) => {

  res.json({
    success: true,
    message: "Welcome to VividNex HRMS API",
    status: "Server Running Successfully"
  })

})

// Route Not Found

app.use((req, res) => {

  res.status(404).json({
    success: false,
    message: "API route not found"
  })

})

// Global Error Handling

app.use((error, req, res, next) => {

  if (res.headersSent) return next(error)
  if (error.publicMessage) return res.status(error.status).json({message:error.publicMessage})
  if (error.code===11000 || error.name==="VersionError") return res.status(409).json({message:"Duplicate entry or concurrent edit. Refresh and try again."})
  if (["ValidationError","CastError","MulterError"].includes(error.name)) return res.status(400).json({message:"Check field values and file limits."})
  console.error("Server Error:", error.name)

  res.status(error.status || 500).json({
    success: false,
    message: "Something went wrong"
  })

})

// Server Configuration



const startServer = async () => {

  const PORT = require("./config/environment").validate(process.env)
  if (process.env.ONBOARDING_BANK_ENCRYPTION_KEY) require("./services/onboardingBankEncryption").getEncryptionKey()
  await connectDB()

  await Promise.all([
    require("./models/Notification").Notice.init(),
    require("./models/Notification").Preferences.init(),
    Attendance.init(),
    Leave.init(),
    Payroll.init(),
    Task.init(),
    JobOpening.init(),
    Candidate.init(),
    RecruitmentApplication.init(),
    RecruitmentInterview.init(),
    RecruitmentOffer.init(),
    PerformanceCycle.init(),
    PerformanceGoal.init(),
    PerformanceReview.init(),
    PerformanceFeedback.init(),
    PerformanceCheckIn.init(),
    PerformanceCompetency.init(),
    PerformanceSkill.init(),
    PerformanceAppraisal.init(),
    PerformancePlan.init(),
    PerformanceSuccessionPlan.init(),
    LearningCourse.init(),
    LearningEnrollment.init(),
    LearningQuizAttempt.init(),
    LearningAssignmentSubmission.init(),
    LearningCertificate.init(),
    LearningPath.init(),
    LearningPathAssignment.init(),
    LearningSession.init(),
    LearningFeedback.init(),
    LearningProfile.init(),
    Onboarding.init(),
    OnboardingTemplate.init(),
    OnboardingChecklist.init(),
    EmployeeDocument.init(),
    EmployeeBankDetails.init(),
    AssetAllocation.init(),
    CompanyPolicy.init(),
    PolicyAcknowledgement.init(),
    ProbationReview.init(),
    OnboardingGeneratedDocument.init(),
    OnboardingMeeting.init(),
    Offboarding.init(),
    OffboardingConfig.init(),
    ExitClearance.init(),
    KnowledgeTransfer.init(),
    ExitInterview.init(),
    FinalSettlement.init(),
    ExitDocument.init(),
    ExitFile.init(),
    ManagedDocument.init(),
    DocumentRequirement.init(),
    DocumentRetentionPolicy.init()
  ])

  await Promise.all(Object.values(mongoose.models).map(model => model.init()))
  const timer = process.env.NOTIFICATIONS_ENABLED !== "false" ? require("./services/notifications").startNotifications() : null
  const server = app.listen(PORT, process.env.BIND_HOST || "0.0.0.0", () => {
    console.log(JSON.stringify({ event: "listening", port: PORT }))
  })
  function shutdown() {
    if (draining) return
    draining = true
    clearInterval(timer)
    console.log(JSON.stringify({ event: "draining" }))
    server.close(async () => {
      try {
        await require("./middleware/activity").flushActivity()
        await mongoose.disconnect()
        console.log(JSON.stringify({ event: "stopped" }))
      } catch { process.exitCode = 1 }
    })
    // SSE connections may otherwise outlive the grace period.
    setTimeout(() => server.closeAllConnections(), 10000).unref()
  }
  process.once("SIGTERM", shutdown)
  process.once("SIGINT", shutdown)
}

module.exports = app

if (require.main === module) startServer().catch(error => {
  console.error(JSON.stringify({ event: "startup_failed", error: error.name, invalid: error.invalid }))
  process.exit(1)
})
