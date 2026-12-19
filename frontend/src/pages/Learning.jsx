import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react"
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  GraduationCap,
  Layers3,
  Plus,
  Search,
  ShieldCheck,
  Users
} from "lucide-react"
import toast from "react-hot-toast"
import api from "../services/api"
import LearningCourseBuilder from "../components/learning/LearningCourseBuilder"
import LearningPlayer from "../components/learning/LearningPlayer"

const LearningCharts = lazy(() => import("../components/learning/LearningCharts"))

const tabs = [
  { id: "Overview", label: "Overview", icon: BarChart3 },
  { id: "Courses", label: "Course library", icon: BookOpen },
  { id: "My Learning", label: "My learning", icon: GraduationCap },
  { id: "Paths", label: "Learning paths", icon: Layers3 },
  { id: "Calendar", label: "Calendar", icon: CalendarDays },
  { id: "Skills", label: "Skills & certificates", icon: Award },
  { id: "Team", label: "Team", icon: Users, roles: ["Admin", "HR", "Manager"] },
  { id: "Reports", label: "Reports", icon: ShieldCheck, roles: ["Admin", "HR", "Manager"] }
]

const dateLabel = (value, includeTime = false) => value
  ? new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    ...(includeTime ? { timeStyle: "short" } : {}),
    timeZone: "Asia/Kolkata"
  }).format(new Date(value))
  : "—"

const fromKolkataInput = (value) => value ? new Date(`${value}:00+05:30`).toISOString() : ""

function StatCard({ title, value, note, icon: Icon, darkMode }) {
  return (
    <article className={`rounded-2xl border p-5 shadow-sm ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}>
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-sm font-medium text-slate-500">{title}</p><p className={`mt-2 text-3xl font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>{value ?? "—"}</p>{note && <p className="mt-1 text-xs text-slate-500">{note}</p>}</div>
        <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"><Icon size={20} /></span>
      </div>
    </article>
  )
}

function CourseCard({ course, enrollment, darkMode, canManage, canAssign, onOpen, onEdit, onStatus, onDuplicate, onAssign }) {
  const statusColor = course.status === "Published" ? "bg-emerald-100 text-emerald-700" : course.status === "Archived" ? "bg-slate-200 text-slate-600" : "bg-amber-100 text-amber-800"
  return (
    <article className={`overflow-hidden rounded-2xl border shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}>
      <div className={`relative h-36 ${darkMode ? "bg-slate-800" : "bg-gradient-to-br from-blue-50 to-indigo-100"}`}>
        {(course.thumbnailKey || course.thumbnailUrl) && <img src={course.thumbnailKey ? `${api.defaults.baseURL}/learning/courses/${course._id}/thumbnail` : course.thumbnailUrl} alt="" className="h-full w-full object-cover" />}
        <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold ${statusColor}`}>{course.status}</span>
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500"><span>{course.category}</span><span>{course.difficulty}</span></div>
        <h3 className={`mt-2 line-clamp-2 min-h-12 text-lg font-bold ${darkMode ? "text-slate-100" : "text-slate-900"}`}>{course.title}</h3>
        <p className="mt-2 line-clamp-2 min-h-10 text-sm text-slate-500">{course.description || "Build practical skills through this curated course."}</p>
        <div className="mt-4 flex items-center gap-4 text-xs text-slate-500"><span className="inline-flex items-center gap-1"><Clock3 size={14} />{Math.max(1, Math.round((course.durationMinutes || 0) / 60))} hr</span><span>{course.modules?.length ?? 0} modules</span><span>{course.courseId}</span></div>
        {enrollment && <div className="mt-4"><div className="mb-1 flex justify-between text-xs"><span>{enrollment.status}</span><span>{enrollment.progressPercentage || 0}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-blue-600" style={{ width: `${enrollment.progressPercentage || 0}%` }} /></div></div>}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="button" onClick={onOpen} className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white">{enrollment?.status === "Enrolled" || enrollment?.status === "In Progress" ? "Continue learning" : enrollment?.status === "Completed" ? "Review course" : "View course"}<ChevronRight size={14} /></button>
          {canManage && course.status === "Draft" && <button type="button" onClick={onEdit} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-600">Edit</button>}
          {canManage && <button type="button" onClick={onDuplicate} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-600">Duplicate</button>}
          {canManage && course.status !== "Archived" && <button type="button" onClick={() => onStatus("Archived")} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 dark:border-rose-900">Archive</button>}
          {canAssign && course.status === "Published" && <button type="button" onClick={onAssign} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-600">Assign</button>}
          {canManage && <button type="button" onClick={() => onStatus(course.status === "Published" ? "Draft" : "Published")} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-600">{course.status === "Published" ? "Unpublish" : "Publish"}</button>}
        </div>
      </div>
    </article>
  )
}

function CourseDetail({ course, enrollment, darkMode, busy, onClose, onEnroll, onStart, onDownloadResource, onSubmitFeedback }) {
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedback, setFeedback] = useState({
    courseRating: 5,
    instructorRating: 5,
    contentRating: 5,
    experienceRating: 5,
    comment: "",
    suggestions: "",
    anonymous: false
  })

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-label="Course details">
      <section className={`max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border p-6 shadow-2xl ${darkMode ? "border-slate-700 bg-[#152238] text-slate-100" : "border-slate-200 bg-white text-slate-900"}`}>
        <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-blue-600">{course.courseId} · {course.category}</p><h2 className="mt-1 text-2xl font-bold">{course.title}</h2></div><button onClick={onClose} className="rounded-lg px-3 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">Close</button></div>
        <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-500">{course.description}</p>
        {course.feedback?.count > 0 && <p className="mt-2 text-xs font-semibold text-amber-600">★ {course.feedback.averageRating}/5 from {course.feedback.count} learner reviews</p>}
        {course.objectives?.length > 0 && <div className="mt-5"><h3 className="font-bold">Learning objectives</h3><ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-500">{course.objectives.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></div>}
        {course.resources?.length > 0 && <div className="mt-5"><h3 className="font-bold">Course resources</h3><div className="mt-2 flex flex-wrap gap-2">{course.resources.filter((resource) => resource.key !== course.thumbnailKey).map((resource) => <button key={resource._id || resource.key} onClick={() => onDownloadResource(course._id, resource.key, resource.name)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-blue-600 dark:border-slate-700">{resource.name}</button>)}</div></div>}
        <div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70"><span className="text-xs text-slate-500">Instructor</span><p className="mt-1 text-sm font-semibold">{course.instructorName || "VividNex Learning"}</p></div><div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70"><span className="text-xs text-slate-500">Duration</span><p className="mt-1 text-sm font-semibold">{course.durationMinutes} minutes</p></div><div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70"><span className="text-xs text-slate-500">Certificate</span><p className="mt-1 text-sm font-semibold">{course.certificateAvailable ? "Available on completion" : "Not issued"}</p></div></div>
        <div className="mt-6"><h3 className="font-bold">Course curriculum</h3><div className="mt-3 space-y-3">{(course.modules || []).map((module) => <div key={module._id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><h4 className="font-semibold">{module.title}</h4>{module.chapters?.map((chapter) => <div key={chapter._id} className="mt-3"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">{chapter.title}</p><ul className="mt-2 space-y-1 text-sm text-slate-500">{chapter.lessons?.map((lesson) => <li key={lesson._id} className="flex justify-between gap-3"><span>{lesson.title}</span><span>{lesson.durationMinutes || 0} min</span></li>)}</ul></div>)}</div>)}</div></div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
          <p className="text-sm text-slate-500">{enrollment ? `${enrollment.status}${enrollment.progressPercentage ? ` · ${enrollment.progressPercentage}% complete` : ""}` : course.enrollmentApprovalRequired ? "Enrollment requires approval" : "Self-enrollment is open"}</p>
          {enrollment && ["Assigned", "Enrolled", "In Progress", "Completed"].includes(enrollment.status)
            ? <button disabled={busy} onClick={onStart} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Open course</button>
            : !enrollment && course.allowSelfEnrollment
              ? <button disabled={busy} onClick={onEnroll} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? "Enrolling..." : "Enroll in course"}</button>
              : null}
        </div>
        {enrollment?.status === "Completed" && <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-700"><button type="button" onClick={() => setFeedbackOpen((value) => !value)} className="text-sm font-bold text-blue-600">Share course feedback</button>{feedbackOpen && <form onSubmit={(event) => { event.preventDefault(); onSubmitFeedback(course._id, feedback) }} className="mt-4 space-y-3"><div className="grid gap-3 sm:grid-cols-2">{[["courseRating", "Course"], ["instructorRating", "Instructor"], ["contentRating", "Content"], ["experienceRating", "Experience"]].map(([key, label]) => <label key={key} className="text-xs font-semibold">{label} rating<select value={feedback[key]} onChange={(event) => setFeedback((value) => ({ ...value, [key]: Number(event.target.value) }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}>{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}</select></label>)}</div><label className="block text-xs font-semibold">Comments<textarea maxLength={3000} rows="3" value={feedback.comment} onChange={(event) => setFeedback((value) => ({ ...value, comment: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><label className="block text-xs font-semibold">Suggestions<textarea maxLength={3000} rows="2" value={feedback.suggestions} onChange={(event) => setFeedback((value) => ({ ...value, suggestions: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={feedback.anonymous} onChange={(event) => setFeedback((value) => ({ ...value, anonymous: event.target.checked }))} />Keep my feedback anonymous</label><button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Submit feedback</button></form>}</div>}
      </section>
    </div>
  )
}

function Learning({ user, darkMode }) {
  const [activeTab, setActiveTab] = useState("Overview")
  const [overview, setOverview] = useState(null)
  const [courses, setCourses] = useState([])
  const [enrollments, setEnrollments] = useState([])
  const [paths, setPaths] = useState([])
  const [sessions, setSessions] = useState([])
  const [certificates, setCertificates] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [skills, setSkills] = useState([])
  const [competencies, setCompetencies] = useState([])
  const [team, setTeam] = useState([])
  const [assignments, setAssignments] = useState([])
  const [quizAssessments, setQuizAssessments] = useState([])
  const [reportEnrollments, setReportEnrollments] = useState([])
  const [profilePreferences, setProfilePreferences] = useState({ interests: [], selectedSkills: [] })
  const [employees, setEmployees] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState("")
  const [courseEditor, setCourseEditor] = useState(null)
  const [courseDetail, setCourseDetail] = useState(null)
  const [activePlayer, setActivePlayer] = useState(null)
  const [pathEditor, setPathEditor] = useState(false)
  const [sessionEditor, setSessionEditor] = useState(false)
  const [courseAssignment, setCourseAssignment] = useState(null)
  const [assignmentDraft, setAssignmentDraft] = useState({ employeeIds: [], departments: [], dueDate: "" })
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([])
  const [pathDraft, setPathDraft] = useState({ title: "", description: "", courseIds: [], departments: [] })
  const [sessionDraft, setSessionDraft] = useState({ title: "", type: "Internal Training", format: "Online", startAt: "", endAt: "", meetingLink: "", location: "", capacity: 30, courseId: "" })
  const [gradeDraft, setGradeDraft] = useState(null)
  const [quizGradeDraft, setQuizGradeDraft] = useState(null)
  const [skillVerify, setSkillVerify] = useState({ employeeId: "", competencyId: "", rating: 3, notes: "" })
  const [preferenceEditor, setPreferenceEditor] = useState(false)
  const [certificateAction, setCertificateAction] = useState(null)

  const canManage = ["Admin", "HR"].includes(user?.role)
  const canManageTeam = ["Admin", "HR", "Manager"].includes(user?.role)
  const pageClass = darkMode ? "text-slate-100" : "text-slate-900"
  const panelClass = `rounded-2xl border p-5 ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`

  const reload = useCallback(async () => {
    const results = await Promise.allSettled([
      api.get("/learning/overview"),
      api.get("/learning/courses", { params: { limit: 100, search: search || undefined } }),
      api.get("/learning/enrollments", { params: { limit: 200 } }),
      api.get("/learning/paths", { params: { limit: 100 } }),
      api.get("/learning/sessions", { params: { status: "Scheduled" } }),
      api.get("/learning/certificates", { params: { limit: 100 } }),
      api.get("/learning/recommendations"),
      api.get("/learning/skills"),
      api.get("/performance/competencies"),
      api.get("/learning/profile/preferences")
    ])
    const [overviewResult, courseResult, enrollmentResult, pathResult, sessionResult, certificateResult, recommendationResult, skillsResult, competencyResult, profileResult] = results
    if (overviewResult.status === "fulfilled") setOverview(overviewResult.value.data)
    if (courseResult.status === "fulfilled") setCourses(courseResult.value.data.courses || [])
    if (enrollmentResult.status === "fulfilled") setEnrollments(enrollmentResult.value.data.enrollments || [])
    if (pathResult.status === "fulfilled") setPaths(pathResult.value.data.paths || [])
    if (sessionResult.status === "fulfilled") setSessions(sessionResult.value.data.sessions || [])
    if (certificateResult.status === "fulfilled") setCertificates(certificateResult.value.data.certificates || [])
    if (recommendationResult.status === "fulfilled") setRecommendations(recommendationResult.value.data.recommendations || [])
    if (skillsResult.status === "fulfilled") setSkills(skillsResult.value.data.skills || [])
    if (competencyResult.status === "fulfilled") setCompetencies(competencyResult.value.data.competencies || [])
    if (profileResult.status === "fulfilled") {
      const profile = profileResult.value.data.profile || {}
      setProfilePreferences({ interests: profile.interests || [], selectedSkills: profile.selectedSkills || [] })
    }
    const failure = results.find((result) => result.status === "rejected")
    if (failure) toast.error(failure.reason.response?.data?.message || "Some learning data could not be loaded")
    setLoading(false)
  }, [search])

  useEffect(() => {
    const timer = window.setTimeout(() => { reload() }, search ? 250 : 0)
    return () => window.clearTimeout(timer)
  }, [reload, search])

  useEffect(() => {
    if (!canManage) return
    let active = true
    Promise.allSettled([
      api.get("/departments"),
      api.get("/employees", { params: { limit: 500 } })
    ]).then(([departmentResult, employeeResult]) => {
      if (!active) return
      if (departmentResult.status === "fulfilled") setDepartments(departmentResult.value.data.departments || departmentResult.value.data || [])
      if (employeeResult.status === "fulfilled") setEmployees(employeeResult.value.data.employees || employeeResult.value.data || [])
    })
    return () => { active = false }
  }, [canManage])

  useEffect(() => {
    if (!canManageTeam || canManage) return undefined
    let active = true
    api.get("/learning/team", { params: { limit: 100 } })
      .then((response) => {
        if (active) setEmployees((response.data.team || []).map((item) => item.employee).filter(Boolean))
      })
      .catch((error) => toast.error(error.response?.data?.message || "Authorized team could not be loaded"))
    return () => { active = false }
  }, [canManage, canManageTeam])

  useEffect(() => {
    if (activeTab !== "Team" || !canManageTeam) return
    let active = true
    Promise.allSettled([
      api.get("/learning/team", { params: { limit: 100 } }),
      api.get("/learning/assignments", { params: { limit: 100 } }),
      api.get("/learning/quiz-attempts/pending")
    ]).then(([teamResult, assignmentResult, quizResult]) => {
      if (!active) return
      if (teamResult.status === "fulfilled") {
        const teamRows = teamResult.value.data.team || []
        setTeam(teamRows)
        if (!canManage) setEmployees(teamRows.map((item) => item.employee).filter(Boolean))
      }
      if (assignmentResult.status === "fulfilled") setAssignments(assignmentResult.value.data.submissions || [])
      if (quizResult.status === "fulfilled") setQuizAssessments(quizResult.value.data.attempts || [])
    })
    return () => { active = false }
  }, [activeTab, canManage, canManageTeam])

  useEffect(() => {
    if (activeTab !== "Reports" || !canManageTeam) return
    let active = true
    api.get("/learning/reports", { params: { limit: 100 } })
      .then((response) => {
        if (active) setReportEnrollments(response.data.report?.enrollments || [])
      })
      .catch((error) => toast.error(error.response?.data?.message || "Learning report could not be loaded"))
    return () => { active = false }
  }, [activeTab, canManageTeam])

  const enrollmentByCourse = useMemo(() => new Map(
    enrollments.map((item) => [String(item.course?._id || item.course), item])
  ), [enrollments])
  const visibleTabs = tabs.filter((tab) => !tab.roles || tab.roles.includes(user?.role))
  const filteredCourses = useMemo(() => courses.filter((course) => {
    const value = search.trim().toLowerCase()
    return !value || `${course.title} ${course.category} ${course.courseId} ${(course.skillsCovered || []).join(" ")}`.toLowerCase().includes(value)
  }), [courses, search])

  async function openCourse(course) {
    try {
      const response = await api.get(`/learning/courses/${course._id}`)
      setCourseDetail(response.data.course)
    } catch (error) {
      toast.error(error.response?.data?.message || "Course details could not be loaded")
    }
  }

  async function editCourse(course) {
    try {
      const response = await api.get(`/learning/courses/${course._id}`)
      setCourseEditor(response.data.course)
    } catch (error) {
      toast.error(error.response?.data?.message || "Course draft could not be loaded")
    }
  }

  async function showPlayer(enrollment, courseOverride) {
    try {
      const course = courseOverride || (await api.get(`/learning/courses/${enrollment.course?._id || enrollment.course}`)).data.course
      setCourseDetail(null)
      setActivePlayer({ enrollment, course })
    } catch (error) {
      toast.error(error.response?.data?.message || "Course content could not be opened")
    }
  }

  async function enroll(course) {
    setSaving(true)
    try {
      const response = await api.post(`/learning/courses/${course._id}/enroll`)
      toast.success(response.data.enrollment.status === "Awaiting Approval" ? "Enrollment request sent for approval" : "You are enrolled")
      setCourseDetail(null)
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Enrollment failed")
    } finally {
      setSaving(false)
    }
  }

  async function submitCourseFeedback(courseId, feedback) {
    try {
      await api.post(`/learning/courses/${courseId}/feedback`, feedback)
      toast.success("Thank you for sharing your course feedback")
      setCourseDetail(null)
    } catch (error) {
      toast.error(error.response?.data?.message || "Course feedback could not be saved")
    }
  }

  async function saveCourse(payload, thumbnail, uploads) {
    setSaving(true)
    try {
      const editingCourse = courseEditor?._id
      let response = editingCourse
        ? await api.put(`/learning/courses/${editingCourse}`, payload)
        : await api.post("/learning/courses", payload)
      let savedCourse = response.data.course
      const files = []
      if (thumbnail) files.push({ file: thumbnail, purpose: "thumbnail" })
      for (const upload of uploads || []) {
        const lesson = savedCourse.modules?.[upload.moduleIndex]?.chapters?.[upload.chapterIndex]?.lessons?.[upload.lessonIndex]
        if (lesson?._id) files.push({ file: upload.file, purpose: "lesson", lessonId: lesson._id })
      }
      for (const item of files) {
        const data = new FormData()
        data.append("file", item.file)
        if (item.purpose === "thumbnail") data.append("purpose", "thumbnail")
        if (item.lessonId) data.append("lessonId", item.lessonId)
        const uploaded = await api.post(`/learning/courses/${savedCourse._id}/resources`, data)
        savedCourse = uploaded.data.course
      }
      setCourseEditor(null)
      toast.success(editingCourse ? "Course draft updated" : "Course draft created")
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Course could not be saved")
    } finally {
      setSaving(false)
    }
  }

  async function changeCourseStatus(course, status) {
    if (status === "Draft" && !window.confirm(`Unpublish "${course.title}"? Current learners will retain their enrollment.`)) return
    if (status === "Published" && !window.confirm(`Publish "${course.title}" for eligible learners?`)) return
    if (status === "Archived" && !window.confirm(`Archive "${course.title}"? Existing learners will retain their access.`)) return
    try {
      await api.patch(`/learning/courses/${course._id}/status`, { status })
      toast.success(`Course ${status.toLowerCase()}`)
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Course status could not be changed")
    }
  }

  async function duplicateCourse(course) {
    try {
      const response = await api.post(`/learning/courses/${course._id}/duplicate`)
      toast.success(`${response.data.course.courseId} draft created`)
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Course could not be duplicated")
    }
  }

  async function downloadResource(courseId, key, name) {
    try {
      const response = await api.get(`/learning/courses/${courseId}/resources/${encodeURIComponent(key)}`, { responseType: "blob" })
      const url = URL.createObjectURL(response.data)
      const link = document.createElement("a")
      link.href = url
      link.download = name
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error(error.response?.data?.message || "Resource could not be downloaded")
    }
  }

  async function createLearningPath(event) {
    event.preventDefault()
    try {
      await api.post("/learning/paths", {
        title: pathDraft.title,
        description: pathDraft.description,
        courses: pathDraft.courseIds.map((courseId) => ({ courseId, prerequisites: [] })),
        assignedDepartments: pathDraft.departments
      })
      toast.success("Learning path created")
      setPathEditor(false)
      setPathDraft({ title: "", description: "", courseIds: [], departments: [] })
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Learning path could not be created")
    }
  }

  async function assignPath(path) {
    if (!selectedEmployeeIds.length) {
      toast.error("Choose at least one employee")
      return
    }
    try {
      const response = await api.post(`/learning/paths/${path._id}/assign`, { employeeIds: selectedEmployeeIds })
      toast.success(`Learning path assigned to ${response.data.assigned} employee(s)`)
      setSelectedEmployeeIds([])
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Learning path assignment failed")
    }
  }

  async function assignCourse(event) {
    event.preventDefault()
    try {
      const response = await api.post(`/learning/courses/${courseAssignment._id}/assign`, {
        employeeIds: assignmentDraft.employeeIds,
        departments: assignmentDraft.departments,
        dueDate: assignmentDraft.dueDate || null
      })
      toast.success(`Training assigned to ${response.data.assigned} employee(s)`)
      setCourseAssignment(null)
      setAssignmentDraft({ employeeIds: [], departments: [], dueDate: "" })
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Training assignment failed")
    }
  }

  async function createSession(event) {
    event.preventDefault()
    try {
      await api.post("/learning/sessions", {
        ...sessionDraft,
        startAt: fromKolkataInput(sessionDraft.startAt),
        endAt: fromKolkataInput(sessionDraft.endAt),
        courseId: sessionDraft.courseId || null
      })
      toast.success("Training session scheduled")
      setSessionEditor(false)
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Session could not be scheduled")
    }
  }

  async function registerSession(session) {
    try {
      await api.post(`/learning/sessions/${session._id}/rsvp`)
      toast.success("You are registered for this session")
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Session registration failed")
    }
  }

  async function approveEnrollment(enrollment, decision) {
    try {
      await api.patch(`/learning/enrollments/${enrollment._id}/decision`, { decision })
      toast.success(`Enrollment ${decision.toLowerCase()}`)
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Enrollment decision could not be saved")
    }
  }

  async function withdrawEnrollment(enrollment) {
    if (!window.confirm("Withdraw from this learning course? Your completed progress will remain on record.")) return
    try {
      await api.patch(`/learning/enrollments/${enrollment._id}/withdraw`)
      toast.success("Course enrollment withdrawn")
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Enrollment could not be withdrawn")
    }
  }

  async function gradeAssignment(event) {
    event.preventDefault()
    try {
      await api.patch(`/learning/assignments/${gradeDraft._id}/grade`, {
        marks: Number(gradeDraft.marks),
        feedback: gradeDraft.feedback
      })
      toast.success("Assignment graded")
      setGradeDraft(null)
      const response = await api.get("/learning/assignments", { params: { limit: 100 } })
      setAssignments(response.data.submissions || [])
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Assignment could not be graded")
    }
  }

  async function gradeQuiz(event) {
    event.preventDefault()
    try {
      await api.patch(`/learning/quiz-attempts/${quizGradeDraft._id}/grade`, { score: Number(quizGradeDraft.score) })
      toast.success("Short-answer assessment graded")
      setQuizGradeDraft(null)
      const response = await api.get("/learning/quiz-attempts/pending")
      setQuizAssessments(response.data.attempts || [])
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Quiz assessment could not be graded")
    }
  }
  async function downloadCertificate(certificate) {
    try {
      const { downloadLearningCertificate } = await import("../utils/learningCertificatePdf")
      await downloadLearningCertificate(certificate)
    } catch (error) {
      toast.error(error.message || "Certificate PDF could not be generated")
    }
  }

  async function saveCertificateAction(event) {
    event.preventDefault()
    try {
      if (certificateAction.action === "Renew") {
        await api.patch(`/learning/certificates/${certificateAction._id}/renew`, {
          expiresAt: fromKolkataInput(`${certificateAction.expiresAt}T23:59`),
          note: certificateAction.note
        })
      } else {
        await api.patch(`/learning/certificates/${certificateAction._id}/revoke`, {
          reason: certificateAction.reason
        })
      }
      toast.success(certificateAction.action === "Renew" ? "Certificate renewed" : "Certificate revoked")
      setCertificateAction(null)
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Certificate status could not be updated")
    }
  }

  async function verifySkill(event) {
    event.preventDefault()
    try {
      await api.post("/learning/skills/verify", skillVerify)
      toast.success("Skill verified")
      setSkillVerify({ employeeId: "", competencyId: "", rating: 3, notes: "" })
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Skill verification failed")
    }
  }

  function exportReport() {
    const rows = [
      ["Employee", "Employee ID", "Department", "Course", "Status", "Progress", "Due date"],
      ...reportEnrollments.map((learning) => [
        learning.employee?.name || "",
        learning.employee?.employeeId || "",
        learning.employee?.department || "",
        learning.course?.title || "",
        learning.status || "",
        learning.progressPercentage ?? "",
        learning.dueDate || ""
      ])
    ]
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n")
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "vividnex-learning-report.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  async function downloadAssignment(submission, revision) {
    try {
      const response = await api.get(`/learning/assignments/${submission._id}/revisions/${revision._id}/file`, { responseType: "blob" })
      const url = URL.createObjectURL(response.data)
      const link = document.createElement("a")
      link.href = url
      link.download = revision.fileName || "assignment-submission"
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error(error.response?.data?.message || "Assignment file could not be downloaded")
    }
  }

  async function savePreferences(event) {
    event.preventDefault()
    try {
      const response = await api.put("/learning/profile/preferences", {
        interests: String(profilePreferences.interests || "").split("\n").map((item) => item.trim()).filter(Boolean),
        selectedSkills: String(profilePreferences.selectedSkills || "").split("\n").map((item) => item.trim()).filter(Boolean)
      })
      setProfilePreferences({
        interests: response.data.profile.interests || [],
        selectedSkills: response.data.profile.selectedSkills || []
      })
      setPreferenceEditor(false)
      toast.success("Learning preferences saved")
      await reload()
    } catch (error) {
      toast.error(error.response?.data?.message || "Learning preferences could not be saved")
    }
  }

  const metric = overview?.metrics || {}

  return (
    <main className={`space-y-6 p-4 sm:p-6 lg:p-8 ${pageClass}`}>
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Learning & development</p><h1 className="mt-1 text-2xl font-bold sm:text-3xl">Learning Management</h1><p className="mt-1 text-sm text-slate-500">Curated learning, practical skills and measurable growth.</p></div>
        {canManage && <button type="button" onClick={() => setCourseEditor({})} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700"><Plus size={17} />Create course</button>}
      </header>

      <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2 dark:border-slate-700" aria-label="Learning sections">
        {visibleTabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => setActiveTab(id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${activeTab === id ? "bg-blue-600 text-white" : darkMode ? "text-slate-300 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"}`}><Icon size={16} />{label}</button>)}
      </nav>

      {loading && !overview ? (
        <div role="status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><div className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /><div className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /><div className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /><div className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /></div>
      ) : activeTab === "Overview" ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Published courses" value={metric.publishedCourses} note={`${metric.totalCourses ?? 0} total courses`} icon={BookOpen} darkMode={darkMode} />
            <StatCard title="Active learners" value={metric.activeLearners} note={`${metric.enrolledEmployees ?? 0} enrolled employees`} icon={Users} darkMode={darkMode} />
            <StatCard title="Course completions" value={metric.completedCourses} note={`${metric.averageCompletionRate ?? 0}% average progress`} icon={CheckCircle2} darkMode={darkMode} />
            <StatCard title="Learning hours" value={metric.totalLearningHours} note={`${metric.certificatesEarned ?? 0} certificates earned`} icon={Clock3} darkMode={darkMode} />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className={`${panelClass} md:col-span-2`}><div className="flex items-center justify-between"><div><h2 className="font-bold">Recommended for you</h2><p className="mt-1 text-xs text-slate-500">Based on your learning history and selected skills</p></div><div className="flex gap-3"><button onClick={() => setPreferenceEditor(true)} className="text-xs font-bold text-slate-500">Learning preferences</button><button onClick={() => setActiveTab("Courses")} className="text-xs font-bold text-blue-600">Explore courses</button></div></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{recommendations.slice(0, 4).map(({ course, reasons }) => <button key={course._id} onClick={() => openCourse(course)} className="rounded-xl border border-slate-200 p-4 text-left hover:border-blue-300 dark:border-slate-700"><span className="text-xs text-slate-500">{course.category} · {course.difficulty}</span><span className="mt-1 block font-semibold">{course.title}</span><span className="mt-2 block text-xs text-blue-600">{reasons.join(" · ")}</span></button>)}{recommendations.length === 0 && <p className="text-sm text-slate-500">Recommendations appear as courses and learning preferences are available.</p>}</div></div>
            <div className={panelClass}><h2 className="font-bold">Learning snapshot</h2><div className="mt-4 space-y-4 text-sm"><div className="flex justify-between"><span className="text-slate-500">Mandatory training</span><strong>{metric.mandatoryTraining ?? 0}</strong></div><div className="flex justify-between"><span className="text-slate-500">Pending training</span><strong>{metric.pendingTraining ?? 0}</strong></div><div className="flex justify-between"><span className="text-slate-500">Overdue training</span><strong className={metric.overdueTraining ? "text-rose-600" : ""}>{metric.overdueTraining ?? 0}</strong></div><div className="flex justify-between"><span className="text-slate-500">Upcoming sessions</span><strong>{metric.upcomingSessions ?? 0}</strong></div><div className="flex justify-between"><span className="text-slate-500">Quiz average</span><strong>{overview?.analytics?.quizPerformance?.averagePercentage ?? 0}%</strong></div></div></div>
          </div>
          <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />}><LearningCharts overview={overview} darkMode={darkMode} /></Suspense>
        </div>
      ) : activeTab === "Courses" ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><Search className="absolute left-3 top-2.5 text-slate-400" size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} className={`w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`} placeholder="Search courses, skills or categories" /></label>{canManage && <select onChange={(event) => {
            api.get("/learning/courses", { params: { limit: 100, status: event.target.value || undefined, search: search || undefined } }).then((response) => setCourses(response.data.courses || [])).catch((error) => toast.error(error.response?.data?.message || "Course filter failed"))
          }} className={`rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}><option value="">All statuses</option>{["Draft", "Published", "Archived"].map((item) => <option key={item}>{item}</option>)}</select>}</div>
          {filteredCourses.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{filteredCourses.map((course) => <CourseCard key={course._id} course={course} enrollment={enrollmentByCourse.get(String(course._id))} darkMode={darkMode} canManage={canManage} canAssign={canManageTeam} onOpen={() => openCourse(course)} onEdit={() => editCourse(course)} onStatus={(status) => changeCourseStatus(course, status)} onDuplicate={() => duplicateCourse(course)} onAssign={() => { setCourseAssignment(course); setAssignmentDraft({ employeeIds: [], departments: [], dueDate: "" }) }} />)}</div> : <div className={`${panelClass} py-16 text-center`}><BookOpen className="mx-auto mb-3 text-slate-400" /><p className="font-semibold">No courses found</p><p className="mt-1 text-sm text-slate-500">Try another search or check back when new courses are published.</p></div>}
        </div>
      ) : activeTab === "My Learning" ? (
        <div className="space-y-4">
          {enrollments.length ? enrollments.map((enrollment) => {
            const course = enrollment.course || courses.find((item) => String(item._id) === String(enrollment.course))
            return <article key={enrollment._id} className={`${panelClass} flex flex-col justify-between gap-4 sm:flex-row sm:items-center`}><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{course?.title || "Learning course"}</h3><span className="rounded-full bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700">{enrollment.status}</span></div><p className="mt-1 text-xs text-slate-500">{course?.category} · Due {dateLabel(enrollment.dueDate)} · Updated {dateLabel(enrollment.lastActivityAt || enrollment.updatedAt)}</p><div className="mt-3 flex max-w-xl items-center gap-3"><div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-blue-600" style={{ width: `${enrollment.progressPercentage || 0}%` }} /></div><span className="w-10 text-right text-xs font-bold">{enrollment.progressPercentage || 0}%</span></div></div><div className="flex gap-2">{["Assigned", "Enrolled", "In Progress", "Completed"].includes(enrollment.status) && <button onClick={() => showPlayer(enrollment)} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">{enrollment.status === "Completed" ? "Review course" : "Continue"}</button>}{!["Completed", "Withdrawn"].includes(enrollment.status) && <button onClick={() => withdrawEnrollment(enrollment)} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600">Withdraw</button>}</div></article>
          }) : <div className={`${panelClass} py-14 text-center`}><GraduationCap className="mx-auto mb-3 text-slate-400" /><p className="font-semibold">Your learning journey starts here</p><p className="mt-1 text-sm text-slate-500">Enroll in a course or check with your manager for assigned learning.</p><button onClick={() => setActiveTab("Courses")} className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Browse courses</button></div>}
        </div>
      ) : activeTab === "Paths" ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Structured learning paths</h2><p className="text-sm text-slate-500">Build skills through sequenced course collections.</p></div>{canManage && <button onClick={() => setPathEditor(true)} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-sm font-bold text-white"><Plus size={16} />Create path</button>}</div>
          {paths.length ? <div className="grid gap-4 lg:grid-cols-2">{paths.map((path) => <article key={path._id} className={panelClass}><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-blue-600">{path.skills?.join(" · ") || "Professional development"}</p><h3 className="mt-1 text-lg font-bold">{path.title}</h3></div>{path.progress !== null && <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{path.progress}% complete</span>}</div><p className="mt-2 text-sm text-slate-500">{path.description}</p><ol className="mt-4 space-y-2">{(path.courses || []).map((item, index) => <li key={`${item.course?._id}-${index}`} className="flex items-center gap-2 text-sm"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold dark:bg-slate-800">{index + 1}</span><button onClick={() => item.course && openCourse(item.course)} className="text-left font-semibold hover:text-blue-600">{item.course?.title || "Course"}</button><span className="text-xs text-slate-500">{item.course?.durationMinutes || 0} min</span></li>)}</ol>{path.assignment?.deadline && <p className="mt-3 text-xs text-slate-500">Target completion: {dateLabel(path.assignment.deadline)}</p>}{canManageTeam && <div className="mt-4 flex flex-wrap items-center gap-2"><select multiple value={selectedEmployeeIds} onChange={(event) => setSelectedEmployeeIds([...event.target.selectedOptions].map((option) => option.value))} className={`min-h-12 max-w-xs rounded-xl border px-3 py-2 text-xs ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} aria-label="Select employees to assign">{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name}</option>)}</select><button onClick={() => assignPath(path)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-600">Assign to selected</button></div>}</article>)}</div> : <div className={`${panelClass} py-12 text-center text-sm text-slate-500`}>No learning paths are currently available.</div>}
        </div>
      ) : activeTab === "Calendar" ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Live training calendar</h2><p className="text-sm text-slate-500">All session times are shown in Asia/Kolkata.</p></div>{canManageTeam && <button onClick={() => setSessionEditor(true)} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-sm font-bold text-white"><Plus size={16} />Schedule session</button>}</div>
          {sessions.length ? sessions.map((session) => {
            const joined = (session.participants || []).some((participant) => String(participant.employee?._id || participant.employee) === String(user?._id))
            return <article key={session._id} className={`${panelClass} flex flex-col justify-between gap-4 md:flex-row md:items-center`}><div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700">{session.type}</span><span className="text-xs text-slate-500">{session.format}</span></div><h3 className="mt-2 font-bold">{session.title}</h3><p className="mt-1 text-sm text-slate-500">{dateLabel(session.startAt, true)} – {dateLabel(session.endAt, true)} · {session.instructor?.name || session.instructorName || "VividNex instructor"}</p><p className="mt-1 text-xs text-slate-500">{session.format === "Online" ? "Online session" : session.location} · {session.participants?.length || 0}/{session.capacity} registered</p></div>{joined ? <div className="flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-600"><CheckCircle2 size={17} />Registered</span>{session.meetingLink && <a href={session.meetingLink} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Join session</a>}</div> : <button onClick={() => registerSession(session)} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Register</button>}</article>
          }) : <div className={`${panelClass} py-14 text-center text-sm text-slate-500`}>No upcoming training sessions.</div>}
        </div>
      ) : activeTab === "Skills" ? (
        <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
          <section className={panelClass}><div className="flex items-center justify-between gap-3"><div><h2 className="font-bold">Skills development</h2><p className="mt-1 text-xs text-slate-500">Skills are linked to course completions and verified assessments.</p></div>{canManageTeam && <button onClick={() => setSkillVerify((value) => ({ ...value, employeeId: user?._id || "" }))} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-600">Verify a skill</button>}</div><div className="mt-4 space-y-3">{skills.length ? skills.map((skill, index) => <div key={skill.competency?._id || index} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60"><div><p className="font-semibold">{skill.competency?.name || "Skill"}</p><p className="text-xs text-slate-500">{skill.competency?.category || "Skill development"}</p></div><div className="text-right"><p className="font-bold text-blue-600">{skill.verifiedRating ? `${skill.verifiedRating}/5 verified` : skill.selfRating ? `${skill.selfRating}/5 self-rated` : "In development"}</p><p className="text-[11px] text-slate-500">{skill.verifiedAt ? dateLabel(skill.verifiedAt) : ""}</p></div></div>) : <p className="py-8 text-center text-sm text-slate-500">No skill records yet. Complete a course to start building your learning profile.</p>}</div></section>
          <section className={panelClass}><h2 className="font-bold">Certificates</h2><div className="mt-4 space-y-3">{certificates.length ? certificates.map((certificate) => <div key={certificate._id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{certificate.courseTitle || certificate.course?.title}</p><p className="mt-1 text-xs text-slate-500">{certificate.certificateId} · {dateLabel(certificate.completedAt)}</p></div><span className={`rounded-full px-2 py-1 text-[11px] font-bold ${certificate.status === "Active" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{certificate.status}</span></div>{(canManage || String(certificate.employee?._id || certificate.employee) === String(user?._id)) && <button onClick={() => downloadCertificate(certificate)} className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-blue-600"><Download size={14} />Download verified PDF</button>}{canManage && certificate.status !== "Revoked" && <div className="mt-3 flex gap-3"><button onClick={() => setCertificateAction({ _id: certificate._id, action: "Renew", expiresAt: "", note: "" })} className="text-xs font-semibold text-blue-600">Renew</button><button onClick={() => setCertificateAction({ _id: certificate._id, action: "Revoke", reason: "" })} className="text-xs font-semibold text-rose-600">Revoke</button></div>}</div>) : <p className="py-8 text-center text-sm text-slate-500">Certificates are issued after course completion.</p>}</div></section>
        </div>
      ) : activeTab === "Team" ? (
        <div className="space-y-5">
          <section className={panelClass}><h2 className="font-bold">Enrollment approvals</h2><div className="mt-3 divide-y divide-slate-200 dark:divide-slate-700">{enrollments.filter((item) => item.status === "Awaiting Approval").map((item) => <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold">{item.employee?.name} · {item.course?.title}</p><p className="text-xs text-slate-500">Requested {dateLabel(item.updatedAt)}</p></div><div className="flex gap-2"><button onClick={() => approveEnrollment(item, "Approved")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">Approve</button><button onClick={() => approveEnrollment(item, "Rejected")} className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white">Reject</button></div></div>)}{!enrollments.some((item) => item.status === "Awaiting Approval") && <p className="py-4 text-sm text-slate-500">No enrollment approvals are waiting.</p>}</div></section>
          <section className={panelClass}><h2 className="font-bold">Team learning progress</h2><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="pb-3">Employee</th><th className="pb-3">Department</th><th className="pb-3">Assigned</th><th className="pb-3">Completed</th><th className="pb-3">Overdue</th><th className="pb-3">Progress</th></tr></thead><tbody className="divide-y divide-slate-200 dark:divide-slate-700">{team.map((item) => <tr key={item.employee?._id}><td className="py-3 font-semibold">{item.employee?.name}<span className="ml-2 text-xs text-slate-500">{item.employee?.employeeId}</span></td><td>{item.employee?.department || "—"}</td><td>{item.metrics?.assigned ?? 0}</td><td>{item.metrics?.completed ?? 0}</td><td className={item.metrics?.overdue ? "font-bold text-rose-600" : ""}>{item.metrics?.overdue ?? 0}</td><td>{item.metrics?.averageProgress ?? 0}%</td></tr>)}</tbody></table>{!team.length && <p className="py-7 text-center text-sm text-slate-500">No team learning records are available.</p>}</div></section>
          <section className={panelClass}><h2 className="font-bold">Assignment submissions</h2><div className="mt-3 space-y-2">{assignments.filter((item) => item.status === "Submitted").map((item) => <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60"><div><p className="font-semibold">{item.employee?.name} · {item.course?.title}</p><p className="text-xs text-slate-500">Submitted {dateLabel(item.updatedAt)}</p><div className="mt-1 flex flex-wrap gap-2">{item.revisions?.map((revision, index) => revision.fileName && <button key={revision._id || index} onClick={() => downloadAssignment(item, revision)} className="text-xs font-semibold text-blue-600">Download {revision.fileName}</button>)}</div></div><button onClick={() => setGradeDraft({ _id: item._id, marks: "", feedback: "" })} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold dark:border-slate-600">Grade</button></div>)}{!assignments.some((item) => item.status === "Submitted") && <p className="py-4 text-sm text-slate-500">No submissions waiting for review.</p>}</div></section>
          <section className={panelClass}><h2 className="font-bold">Short-answer quiz assessments</h2><div className="mt-3 space-y-3">{quizAssessments.map((attempt) => <article key={attempt._id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{attempt.employee?.name} · {attempt.course?.title}</p><p className="text-xs text-slate-500">Attempt {attempt.attemptNumber} · Submitted {dateLabel(attempt.submittedAt)} · {attempt.totalMarks} total marks</p></div><button onClick={() => setQuizGradeDraft({ _id: attempt._id, score: attempt.score ?? 0, totalMarks: attempt.totalMarks })} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold dark:border-slate-600">Grade assessment</button></div><div className="mt-3 space-y-2">{attempt.questions.map((question) => <div key={question.question} className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-900/60"><p className="font-semibold">{question.prompt} · {question.marks} marks</p><p className="mt-1 text-slate-600 dark:text-slate-300">Response: {typeof question.response === "string" ? question.response : JSON.stringify(question.response ?? "No response")}</p>{question.gradingGuide && <p className="mt-1 text-slate-500">Grading guide: {question.gradingGuide}</p>}</div>)}</div></article>)}{!quizAssessments.length && <p className="py-4 text-sm text-slate-500">No short-answer quizzes are waiting for review.</p>}</div></section>
        </div>
      ) : (
        <div className="space-y-5"><div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Learning reports</h2><p className="text-sm text-slate-500">Export learning records for employees in your authorized scope.</p></div><button onClick={exportReport} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white"><Download size={16} />Export CSV</button></div><div className={panelClass}><h3 className="font-bold">Completion by department</h3><div className="mt-4 h-80"><Suspense fallback={<div className="h-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />}><LearningCharts overview={overview} darkMode={darkMode} /></Suspense></div></div><div className={panelClass}><p className="text-sm text-slate-500">Report fields: employee, employee ID, department, assigned course, status, completion progress and due date. Data is limited by your role scope.</p></div></div>
      )}

      {courseEditor && <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-3"><LearningCourseBuilder course={courseEditor._id ? courseEditor : null} departments={departments} employees={employees} courses={courses} darkMode={darkMode} saving={saving} onSave={saveCourse} onCancel={() => setCourseEditor(null)} /></div>}
      {courseDetail && <CourseDetail course={courseDetail} enrollment={enrollmentByCourse.get(String(courseDetail._id))} darkMode={darkMode} busy={saving} onClose={() => setCourseDetail(null)} onEnroll={() => enroll(courseDetail)} onStart={() => showPlayer(enrollmentByCourse.get(String(courseDetail._id)), courseDetail)} onDownloadResource={downloadResource} onSubmitFeedback={submitCourseFeedback} />}
      {activePlayer && <LearningPlayer course={activePlayer.course} enrollment={activePlayer.enrollment} darkMode={darkMode} onClose={() => setActivePlayer(null)} onUpdated={reload} />}

      {courseAssignment && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={assignCourse} className={`w-full max-w-xl space-y-4 rounded-2xl border p-6 shadow-xl ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}><div><h2 className="text-lg font-bold">Assign training</h2><p className="mt-1 text-sm text-slate-500">{courseAssignment.title}</p></div><label className="block text-xs font-semibold">Employees<select multiple value={assignmentDraft.employeeIds} onChange={(event) => setAssignmentDraft((value) => ({ ...value, employeeIds: [...event.target.selectedOptions].map((option) => option.value) }))} className={`mt-1 min-h-28 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId} · {employee.department || "Unassigned"}</option>)}</select></label>{canManage && <label className="block text-xs font-semibold">Departments<select multiple value={assignmentDraft.departments} onChange={(event) => setAssignmentDraft((value) => ({ ...value, departments: [...event.target.selectedOptions].map((option) => option.value) }))} className={`mt-1 min-h-20 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}>{departments.map((department) => <option key={department._id} value={department.name}>{department.name}</option>)}</select></label>}<label className="block text-xs font-semibold">Due date<input type="date" value={assignmentDraft.dueDate} onChange={(event) => setAssignmentDraft((value) => ({ ...value, dueDate: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><p className="text-xs text-slate-500">Select employees or departments. Existing enrollments are preserved.</p><div className="flex justify-end gap-2"><button type="button" onClick={() => setCourseAssignment(null)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button><button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Assign training</button></div></form></div>}

      {pathEditor && <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={createLearningPath} className={`w-full max-w-xl space-y-4 rounded-2xl border p-6 shadow-2xl ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}><div className="flex items-center justify-between"><h2 className="text-lg font-bold">Create learning path</h2><button type="button" onClick={() => setPathEditor(false)} className="text-sm text-slate-500">Close</button></div><label className="block text-xs font-semibold">Path name<input required maxLength={160} value={pathDraft.title} onChange={(event) => setPathDraft((value) => ({ ...value, title: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><label className="block text-xs font-semibold">Description<textarea maxLength={3000} rows="3" value={pathDraft.description} onChange={(event) => setPathDraft((value) => ({ ...value, description: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><label className="block text-xs font-semibold">Course sequence<select required multiple value={pathDraft.courseIds} onChange={(event) => setPathDraft((value) => ({ ...value, courseIds: [...event.target.selectedOptions].map((option) => option.value) }))} className={`mt-1 min-h-28 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}>{courses.filter((course) => course.status === "Published").map((course) => <option key={course._id} value={course._id}>{course.courseId} · {course.title}</option>)}</select><span className="mt-1 block font-normal text-slate-500">Use Ctrl/Cmd-click to select multiple courses. Selected items are sequenced by the backend.</span></label>{canManage && <label className="block text-xs font-semibold">Departments (optional)<select multiple value={pathDraft.departments} onChange={(event) => setPathDraft((value) => ({ ...value, departments: [...event.target.selectedOptions].map((option) => option.value) }))} className={`mt-1 min-h-20 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}>{departments.map((department) => <option key={department._id} value={department.name}>{department.name}</option>)}</select></label>}<div className="flex justify-end gap-2"><button type="button" onClick={() => setPathEditor(false)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button><button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Save path</button></div></form></div>}

      {sessionEditor && <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={createSession} className={`max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border p-6 shadow-2xl ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold">Schedule training session</h2><p className="text-xs text-slate-500">Times are entered in Asia/Kolkata.</p></div><button type="button" onClick={() => setSessionEditor(false)} className="text-sm text-slate-500">Close</button></div><label className="block text-xs font-semibold">Session title<input required maxLength={180} value={sessionDraft.title} onChange={(event) => setSessionDraft((value) => ({ ...value, title: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold">Type<select value={sessionDraft.type} onChange={(event) => setSessionDraft((value) => ({ ...value, type: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}>{["Live Training", "Workshop", "Webinar", "Internal Training", "External Training"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-xs font-semibold">Format<select value={sessionDraft.format} onChange={(event) => setSessionDraft((value) => ({ ...value, format: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}><option>Online</option><option>Offline</option></select></label><label className="text-xs font-semibold">Starts<input required type="datetime-local" value={sessionDraft.startAt} onChange={(event) => setSessionDraft((value) => ({ ...value, startAt: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><label className="text-xs font-semibold">Ends<input required type="datetime-local" value={sessionDraft.endAt} onChange={(event) => setSessionDraft((value) => ({ ...value, endAt: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label>{sessionDraft.format === "Online" ? <label className="text-xs font-semibold sm:col-span-2">HTTPS meeting link<input type="url" required maxLength={1000} value={sessionDraft.meetingLink} onChange={(event) => setSessionDraft((value) => ({ ...value, meetingLink: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label> : <label className="text-xs font-semibold sm:col-span-2">Location<input required maxLength={500} value={sessionDraft.location} onChange={(event) => setSessionDraft((value) => ({ ...value, location: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label>}<label className="text-xs font-semibold">Capacity<input required type="number" min="1" max="10000" value={sessionDraft.capacity} onChange={(event) => setSessionDraft((value) => ({ ...value, capacity: Number(event.target.value) }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><label className="text-xs font-semibold">Related course<select value={sessionDraft.courseId} onChange={(event) => setSessionDraft((value) => ({ ...value, courseId: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}><option value="">None</option>{courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>)}</select></label></div><div className="flex justify-end gap-2"><button type="button" onClick={() => setSessionEditor(false)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button><button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Schedule session</button></div></form></div>}

      {gradeDraft && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={gradeAssignment} className={`w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-xl ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}><h2 className="text-lg font-bold">Grade assignment</h2><label className="block text-xs font-semibold">Marks<input required type="number" min="0" step="0.1" value={gradeDraft.marks} onChange={(event) => setGradeDraft((value) => ({ ...value, marks: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><label className="block text-xs font-semibold">Feedback<textarea maxLength={3000} rows="4" value={gradeDraft.feedback} onChange={(event) => setGradeDraft((value) => ({ ...value, feedback: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setGradeDraft(null)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button><button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Save grade</button></div></form></div>}

      {certificateAction && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={saveCertificateAction} className={`w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-xl ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}><h2 className="text-lg font-bold">{certificateAction.action} certificate</h2>{certificateAction.action === "Renew" ? <><label className="block text-xs font-semibold">Valid through<input required type="date" min={new Date().toISOString().slice(0, 10)} value={certificateAction.expiresAt} onChange={(event) => setCertificateAction((value) => ({ ...value, expiresAt: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><label className="block text-xs font-semibold">Renewal note<input maxLength={500} value={certificateAction.note} onChange={(event) => setCertificateAction((value) => ({ ...value, note: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label></> : <label className="block text-xs font-semibold">Reason for revocation<textarea required maxLength={500} rows="3" value={certificateAction.reason} onChange={(event) => setCertificateAction((value) => ({ ...value, reason: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label>}<div className="flex justify-end gap-2"><button type="button" onClick={() => setCertificateAction(null)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button><button className={`rounded-xl px-4 py-2 text-sm font-bold text-white ${certificateAction.action === "Revoke" ? "bg-rose-600" : "bg-blue-600"}`}>Confirm</button></div></form></div>}

      {quizGradeDraft && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={gradeQuiz} className={`w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-xl ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}><h2 className="text-lg font-bold">Grade quiz assessment</h2><p className="text-sm text-slate-500">Enter the final score, including any automatically marked answers, out of {quizGradeDraft.totalMarks}.</p><label className="block text-xs font-semibold">Final score<input required type="number" min="0" max={quizGradeDraft.totalMarks} step="0.1" value={quizGradeDraft.score} onChange={(event) => setQuizGradeDraft((value) => ({ ...value, score: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setQuizGradeDraft(null)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button><button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Submit grade</button></div></form></div>}

      {preferenceEditor && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={savePreferences} className={`w-full max-w-lg space-y-4 rounded-2xl border p-6 shadow-xl ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}><div><h2 className="text-lg font-bold">Learning preferences</h2><p className="mt-1 text-xs text-slate-500">Save interests and skills to improve course recommendations.</p></div><label className="block text-xs font-semibold">Interests (one per line)<textarea rows="4" maxLength="3000" value={Array.isArray(profilePreferences.interests) ? profilePreferences.interests.join("\n") : profilePreferences.interests} onChange={(event) => setProfilePreferences((value) => ({ ...value, interests: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><label className="block text-xs font-semibold">Skills to develop (one per line)<textarea rows="4" maxLength="3000" value={Array.isArray(profilePreferences.selectedSkills) ? profilePreferences.selectedSkills.join("\n") : profilePreferences.selectedSkills} onChange={(event) => setProfilePreferences((value) => ({ ...value, selectedSkills: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setPreferenceEditor(false)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button><button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Save preferences</button></div></form></div>}

      {skillVerify.employeeId !== "" && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={verifySkill} className={`w-full max-w-lg space-y-4 rounded-2xl border p-6 shadow-xl ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}><h2 className="text-lg font-bold">Verify employee skill</h2><label className="block text-xs font-semibold">Employee<select required value={skillVerify.employeeId} onChange={(event) => setSkillVerify((value) => ({ ...value, employeeId: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}><option value="">Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId}</option>)}</select></label><label className="block text-xs font-semibold">Competency<select required value={skillVerify.competencyId} onChange={(event) => setSkillVerify((value) => ({ ...value, competencyId: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}><option value="">Select competency</option>{competencies.filter((item) => item.active).map((item) => <option key={item._id} value={item._id}>{item.name} · {item.category}</option>)}</select></label><label className="block text-xs font-semibold">Assessment rating<input required type="number" min="1" max="5" value={skillVerify.rating} onChange={(event) => setSkillVerify((value) => ({ ...value, rating: Number(event.target.value) }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><label className="block text-xs font-semibold">Assessment notes<textarea required maxLength={1000} rows="3" value={skillVerify.notes} onChange={(event) => setSkillVerify((value) => ({ ...value, notes: event.target.value }))} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setSkillVerify({ employeeId: "", competencyId: "", rating: 3, notes: "" })} className="rounded-xl border px-4 py-2 text-sm">Cancel</button><button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Verify skill</button></div></form></div>}
    </main>
  )
}

export default Learning
