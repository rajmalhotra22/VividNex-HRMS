import { createElement, lazy, Suspense, useCallback, useEffect, useState } from "react"
import {
  Archive,
  Copy,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  BriefcaseBusiness,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  FileCheck2,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  Users
} from "lucide-react"
import toast from "react-hot-toast"

import api from "../services/api"
import {
  CandidateForm,
  ConfirmDialog,
  FeedbackForm,
  InterviewForm,
  JobForm,
  Modal,
  OfferForm
} from "../components/recruitment/RecruitmentForms"
import {
  candidateStages,
  candidateSources,
  formatCandidateName,
  formatIndiaDate,
  formatIndiaDateTime,
  fromIndiaDateTimeInput,
  statusClass,
  toIndiaDateTimeInput
} from "../utils/recruitmentUtils"

const RecruitmentBoard = lazy(() => import("../components/recruitment/RecruitmentBoard"))
const RecruitmentOverview = lazy(() => import("../components/recruitment/RecruitmentOverview"))
const CandidateDrawer = lazy(() => import("../components/recruitment/CandidateDrawer"))
const OfferPreview = lazy(() => import("../components/recruitment/OfferPreview"))

const adminHrTabs = [
  ["Overview", LayoutGrid],
  ["Job Openings", BriefcaseBusiness],
  ["Candidates", Users],
  ["Hiring Pipeline", ClipboardList],
  ["Interviews", CalendarDays],
  ["Offers", FileCheck2],
  ["Analytics", LayoutGrid]
]

const managerTabs = [
  ["Job Openings", BriefcaseBusiness],
  ["Candidates", Users],
  ["Hiring Pipeline", ClipboardList],
  ["Interviews", CalendarDays],
  ["Offers", FileCheck2]
]

const employeeTabs = [
  ["Job Openings", BriefcaseBusiness],
  ["My Applications", ClipboardList]
]

const selectClass = "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"

function currency(value) {
  if (!value) return "Not disclosed"
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value)
}

function initials(name) {
  return formatCandidateName(name)
}

function EmptyState({ title, message, action, onAction }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
        <BriefcaseBusiness size={22} />
      </div>
      <h3 className="mt-4 text-sm font-bold text-slate-800">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{message}</p>
      {action && (
        <button onClick={onAction} className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
          {action}
        </button>
      )}
    </div>
  )
}

function Pager({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
      <p className="text-xs text-slate-500">Page {page} of {totalPages}</p>
      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page" className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronLeft size={16} /></button>
        <button disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Next page" className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronRight size={16} /></button>
      </div>
    </div>
  )
}

function FieldValue({ label, value }) {
  return <div><p className="text-[11px] text-slate-400">{label}</p><p className="mt-1 text-sm font-medium text-slate-700">{value || "—"}</p></div>
}

function InterviewCalendar({ interviews, month, setMonth }) {
  const firstDay = new Date(`${month}-01T00:00:00Z`)
  const year = firstDay.getUTCFullYear()
  const monthIndex = firstDay.getUTCMonth()
  const leading = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay()
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  const interviewDays = new Map()
  interviews.forEach((interview) => {
    const key = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date(interview.startsAt))
    interviewDays.set(key, [...(interviewDays.get(key) || []), interview])
  })
  const monthLabel = firstDay.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })
  const cells = [...Array(leading).fill(null), ...Array.from({ length: days }, (_, index) => index + 1)]
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-800">{monthLabel}</h3>
        <div className="flex gap-2">
          <button onClick={() => {
            const date = new Date(Date.UTC(year, monthIndex - 1, 1))
            setMonth(date.toISOString().slice(0, 7))
          }} aria-label="Previous month" className="rounded-lg border border-slate-200 p-2"><ChevronLeft size={15} /></button>
          <button onClick={() => {
            const date = new Date(Date.UTC(year, monthIndex + 1, 1))
            setMonth(date.toISOString().slice(0, 7))
          }} aria-label="Next month" className="rounded-lg border border-slate-200 p-2"><ChevronRight size={15} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div key={day} className="py-2 text-center text-[10px] font-semibold text-slate-400">{day}</div>)}
        {cells.map((day, index) => {
          if (!day) return <div key={`empty-${index}`} />
          const dateKey = `${month}-${String(day).padStart(2, "0")}`
          const events = interviewDays.get(dateKey) || []
          return (
            <div key={dateKey} className={`min-h-16 rounded-lg border p-1.5 ${events.length ? "border-blue-100 bg-blue-50" : "border-slate-100"}`}>
              <span className="text-[11px] font-medium text-slate-600">{day}</span>
              {events.slice(0, 2).map((event) => (
                <p key={event._id} title={`${event.application?.candidate?.name} · ${event.round}`} className="mt-1 truncate rounded bg-blue-600 px-1 py-0.5 text-[9px] text-white">
                  {new Date(event.startsAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })} {event.application?.candidate?.name}
                </p>
              ))}
              {events.length > 2 && <p className="text-[9px] text-blue-700">+{events.length - 2} more</p>}
            </div>
          )
        })}
      </div>
      {!interviews.length && <p className="mt-4 text-center text-xs text-slate-400">No interviews in this month.</p>}
    </div>
  )
}

function Recruitment({ user, darkMode, setActiveMenu }) {
  const role = user?.role
  const isAdminHr = ["Admin", "HR"].includes(role)
  const isManager = role === "Manager"
  const tabs = isAdminHr ? adminHrTabs : isManager ? managerTabs : employeeTabs
  const [activeTab, setActiveTab] = useState(isAdminHr ? "Overview" : isManager ? "Job Openings" : "Job Openings")
  const [overview, setOverview] = useState(null)
  const [jobs, setJobs] = useState([])
  const [candidateJobs, setCandidateJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [interviews, setInterviews] = useState([])
  const [offers, setOffers] = useState([])
  const [departments, setDepartments] = useState([])
  const [managers, setManagers] = useState([])
  const [interviewers, setInterviewers] = useState([])
  const [loading, setLoading] = useState(true)
  const [optionsLoading, setOptionsLoading] = useState(false)
  const [error, setError] = useState("")
  const [refresh, setRefresh] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [jobFilter, setJobFilter] = useState("")
  const [departmentFilter, setDepartmentFilter] = useState("")
  const [sourceFilter, setSourceFilter] = useState("")
  const [sortOrder, setSortOrder] = useState("desc")
  const [view, setView] = useState("board")
  const [showJobForm, setShowJobForm] = useState(false)
  const [editingJob, setEditingJob] = useState(null)
  const [jobDetails, setJobDetails] = useState(null)
  const [showCandidateForm, setShowCandidateForm] = useState(false)
  const [editingApplication, setEditingApplication] = useState(null)
  const [candidateDrawerId, setCandidateDrawerId] = useState(null)
  const [showInterviewForm, setShowInterviewForm] = useState(false)
  const [showOfferForm, setShowOfferForm] = useState(false)
  const [feedbackInterview, setFeedbackInterview] = useState(null)
  const [rescheduleInterview, setRescheduleInterview] = useState(null)
  const [rescheduleValue, setRescheduleValue] = useState("")
  const [previewOffer, setPreviewOffer] = useState(null)
  const [month, setMonth] = useState(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7))
  const [finalDecision, setFinalDecision] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const [busy, setBusy] = useState(false)
  const [activationResult, setActivationResult] = useState(null)
  const [listInterviews, setListInterviews] = useState(false)

  const refreshData = useCallback(() => setRefresh((value) => value + 1), [])

  useEffect(() => {
    setPage(1)
  }, [activeTab, search, statusFilter, jobFilter, departmentFilter, sourceFilter])

  useEffect(() => {
    if (!isAdminHr) return
    let active = true
    async function loadOptions() {
      try {
        setOptionsLoading(true)
        const [departmentResponse, managerResponse, interviewerResponse] = await Promise.all([
          api.get("/recruitment/departments"),
          api.get("/recruitment/managers"),
          api.get("/recruitment/interviewers")
        ])
        if (!active) return
        setDepartments(departmentResponse.data.departments || [])
        setManagers(managerResponse.data.managers || [])
        setInterviewers(interviewerResponse.data.interviewers || [])
        const jobResponse = await api.get("/recruitment/jobs", {
          params: { status: "Open", page: 1, limit: 50 }
        })
        if (active) setCandidateJobs(jobResponse.data.jobs || [])
      } catch (requestError) {
        if (active) toast.error(requestError.response?.data?.message || "Unable to load recruitment form options")
      } finally {
        if (active) setOptionsLoading(false)
      }
    }
    loadOptions()
    return () => { active = false }
  }, [isAdminHr])

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError("")
      try {
        if (activeTab === "Overview" || activeTab === "Analytics") {
          const response = await api.get("/recruitment/overview")
          if (active) setOverview(response.data)
        } else if (activeTab === "Job Openings") {
          const response = await api.get("/recruitment/jobs", {
            params: {
              page,
              limit: 10,
              search: search || undefined,
              status: statusFilter || undefined,
              department: departmentFilter || undefined,
              sort: "createdAt",
              order: sortOrder
            }
          })
          if (active) {
            setJobs(response.data.jobs || [])
            setTotal(response.data.total || 0)
            setTotalPages(response.data.totalPages || 1)
          }
        } else if (activeTab === "Candidates" || activeTab === "Hiring Pipeline" || activeTab === "My Applications" || activeTab === "Interviews" || activeTab === "Offers") {
          const isEmployee = role === "Employee"
          const requestList = activeTab === "Offers"
            ? api.get(isManager ? "/recruitment/offers/manager" : "/recruitment/offers", { params: { page, limit: 10 } })
            : isEmployee
              ? api.get("/recruitment/applications/my")
              : api.get("/recruitment/candidates", {
                params: {
                  page,
                  limit: activeTab === "Interviews" ? 50 : 10,
                  search: search || undefined,
                  status: statusFilter || undefined,
                  job: jobFilter || undefined,
                  source: sourceFilter || undefined,
                  order: sortOrder
                }
              })
          const requestApplications = activeTab === "Offers" && isAdminHr
            ? api.get("/recruitment/candidates", { params: { page: 1, limit: 50 } })
            : Promise.resolve({ data: { applications: [] } })
          const requestInterviews = activeTab === "Interviews" && isAdminHr
            ? api.get("/recruitment/interviewers")
            : activeTab === "Interviews" && isManager
              ? api.get("/recruitment/interviewers")
              : Promise.resolve({ data: { interviewers: [] } })
          const requestScheduled = activeTab === "Interviews"
            ? api.get("/recruitment/interviews", {
              params: {
                page: 1,
                limit: 50,
                from: `${month}-01T00:00:00+05:30`,
                to: `${month}-${new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate()}T23:59:59+05:30`
              }
            })
            : Promise.resolve({ data: { interviews: [] } })
          const [listResponse, applicationsResponse, interviewersResponse, scheduleResponse] = await Promise.all([
            requestList,
            requestApplications,
            requestInterviews,
            requestScheduled
          ])
          if (!active) return
          if (activeTab === "Offers") {
            setOffers(listResponse.data.offers || [])
            setTotal(listResponse.data.total ?? listResponse.data.offers?.length ?? 0)
            setTotalPages(listResponse.data.totalPages || 1)
            if (isAdminHr) setApplications(applicationsResponse.data.applications || [])
          } else {
            const list = isEmployee
              ? listResponse.data.applications || []
              : listResponse.data.applications || []
            setApplications(list)
            setTotal(listResponse.data.total ?? list.length)
            setTotalPages(listResponse.data.totalPages || 1)
          }
          if (activeTab === "Interviews") {
            setInterviews(scheduleResponse.data.interviews || [])
            setInterviewers(interviewersResponse.data.interviewers || [])
          }
        }
      } catch (requestError) {
        if (active) {
          const message = requestError.response?.data?.message || "Unable to load recruitment data"
          setError(message)
          toast.error(message)
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [activeTab, page, search, statusFilter, jobFilter, departmentFilter, sourceFilter, sortOrder, refresh, month, role, isAdminHr, isManager])

  function showConfirmation(config) {
    setConfirmation(config)
  }

  async function submitJob(values) {
    try {
      setBusy(true)
      if (editingJob) {
        await api.put(`/recruitment/jobs/${editingJob._id}`, values)
        toast.success("Job opening updated")
      } else {
        await api.post("/recruitment/jobs", values)
        toast.success("Job opening created")
      }
      setShowJobForm(false)
      setEditingJob(null)
      refreshData()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Unable to save job opening")
    } finally {
      setBusy(false)
    }
  }

  async function performJobAction(job, action) {
    try {
      setBusy(true)
      if (action === "Submit") {
        await api.post(`/recruitment/jobs/${job._id}/submit`)
      } else if (action === "Manager approve" || action === "Manager reject") {
        await api.post(`/recruitment/jobs/${job._id}/manager-decision`, {
          decision: action === "Manager approve" ? "Approved" : "Rejected"
        })
      } else if (action === "Approve requisition" || action === "Reject requisition") {
        await api.post(`/recruitment/jobs/${job._id}/approval`, {
          decision: action === "Approve requisition" ? "Approved" : "Rejected"
        })
      } else {
        await api.patch(`/recruitment/jobs/${job._id}/state`, {
          action: action === "Open" ? "Open" : action
        })
      }
      toast.success(`Job requisition ${action.toLowerCase()}`)
      setJobDetails(null)
      setConfirmation(null)
      refreshData()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Unable to update job")
    } finally {
      setBusy(false)
    }
  }

  async function submitCandidate({ formData, photo }) {
    try {
      setBusy(true)
      let candidateId
      if (editingApplication) {
        await api.put(`/recruitment/candidate-profiles/${editingApplication.candidate._id}`, formData)
        candidateId = editingApplication.candidate._id
      } else {
        const response = await api.post("/recruitment/candidates", formData)
        candidateId = response.data.candidate._id
      }
      let photoFailed = false
      if (photo) {
        try {
          const photoData = new FormData()
          photoData.append("photo", photo)
          await api.post(`/recruitment/candidate-profiles/${candidateId}/photo`, photoData)
        } catch {
          photoFailed = true
        }
      }
      toast[photoFailed ? "error" : "success"](
        photoFailed
          ? "Candidate saved, but the photo could not be uploaded"
          : editingApplication ? "Candidate profile updated" : "Candidate added to pipeline"
      )
      setShowCandidateForm(false)
      setEditingApplication(null)
      refreshData()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Unable to save candidate")
    } finally {
      setBusy(false)
    }
  }

  async function updateCandidateStatus(application, status, rejectionReason = "") {
    try {
      setBusy(true)
      await api.patch(`/recruitment/candidates/${application._id}/status`, {
        status,
        rejectionReason,
        note: status === "Hired" ? "Accepted offer; candidate hired" : rejectionReason,
        confirmFinal: ["Hired", "Rejected"].includes(status)
      })
      toast.success(`Candidate moved to ${status}`)
      setFinalDecision(null)
      refreshData()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Unable to update candidate")
    } finally {
      setBusy(false)
    }
  }

  function requestStatusChange(application, status) {
    if (!candidateStages.includes(status)) return
    if (["Hired", "Rejected"].includes(status)) {
      setFinalDecision({ application, status, rejectionReason: "" })
      return
    }
    updateCandidateStatus(application, status)
  }

  async function saveInterview(values) {
    try {
      setBusy(true)
      await api.post("/recruitment/interviews", values)
      toast.success("Interview scheduled in Asia/Kolkata time")
      setShowInterviewForm(false)
      refreshData()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Unable to schedule interview")
    } finally {
      setBusy(false)
    }
  }

  async function updateInterviewAction(interview, action, startsAt) {
    try {
      setBusy(true)
      await api.patch(`/recruitment/interviews/${interview._id}`, {
        action,
        startsAt,
        durationMinutes: interview.durationMinutes
      })
      toast.success(action === "Cancel" ? "Interview cancelled" : "Interview rescheduled")
      setConfirmation(null)
      setRescheduleInterview(null)
      refreshData()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Unable to update interview")
    } finally {
      setBusy(false)
    }
  }

  async function submitFeedback(values) {
    try {
      setBusy(true)
      await api.put(`/recruitment/interviews/${feedbackInterview._id}/feedback`, values)
      toast.success("Interview feedback saved")
      setFeedbackInterview(null)
      refreshData()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Unable to save feedback")
    } finally {
      setBusy(false)
    }
  }

  async function createOffer(values) {
    try {
      setBusy(true)
      await api.post("/recruitment/offers", values)
      toast.success("Offer submitted for manager approval")
      setShowOfferForm(false)
      refreshData()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Unable to create offer")
    } finally {
      setBusy(false)
    }
  }

  async function performOfferAction(offer, action) {
    if (busy) return
    try {
      setBusy(true)
      if (action === "Manager approve" || action === "Manager reject") {
        await api.post(`/recruitment/offers/${offer._id}/manager-decision`, {
          decision: action === "Manager approve" ? "Approved" : "Rejected"
        })
      } else if (action === "Approve" || action === "Reject") {
        await api.post(`/recruitment/offers/${offer._id}/approval`, {
          decision: action === "Approve" ? "Approved" : "Rejected"
        })
      } else if (action === "Resubmit") {
        await api.post(`/recruitment/offers/${offer._id}/resubmit`)
      } else if (action === "Accepted" || action === "Declined") {
        await api.post(`/recruitment/offers/${offer._id}/response`, {
          response: action,
          confirm: true
        })
      } else if (action === "Convert") {
        const response = await api.post(`/recruitment/offers/${offer._id}/convert`, { confirm: true })
        setActivationResult(response.data)
        if (response.data.emailSent === true) {
          toast.success("Employee created and activation email sent")
        } else {
          toast("Employee created, but email delivery was not confirmed", { icon: "⚠️" })
        }
      } else {
        toast.error("Invalid offer action")
        return
      }
      if (action !== "Convert") toast.success(`Offer ${action.toLowerCase()}`)
      setConfirmation(null)
      refreshData()
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Unable to update offer")
    } finally {
      setBusy(false)
    }
  }

  async function copyActivationLink() {
    try {
      await navigator.clipboard.writeText(activationResult.activationLink)
      toast.success("Private activation link copied")
    } catch {
      toast.error("Unable to copy the activation link")
    }
  }

  function renderJobOpenings() {
    const canManageJobs = isAdminHr
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Job openings</h2>
            <p className="mt-1 text-xs text-slate-500">{total} requisitions · role-scoped access</p>
          </div>
          {canManageJobs && (
            <button disabled={optionsLoading} onClick={() => { setEditingJob(null); setShowJobForm(true) }} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
              <Plus size={17} /> Create job opening
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[230px] flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or job ID..." className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500" />
          </div>
          {canManageJobs && (
            <select className={selectClass} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">All statuses</option>
              {["Draft", "Pending Approval", "Open", "Closed", "Archived"].map((status) => <option key={status}>{status}</option>)}
            </select>
          )}
          {canManageJobs && (
            <select className={selectClass} value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)}>
              <option value="">All departments</option>
              {departments.map((department) => <option key={department._id} value={department._id}>{department.name}</option>)}
            </select>
          )}
          <button onClick={() => setSortOrder((value) => value === "desc" ? "asc" : "desc")} aria-label="Toggle job sorting" className="rounded-xl border border-slate-200 bg-white px-3 text-slate-600">
            {sortOrder === "desc" ? <ArrowDownWideNarrow size={17} /> : <ArrowUpWideNarrow size={17} />}
          </button>
        </div>
        {loading ? (
          <div className="space-y-3">{[1, 2, 3].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl bg-slate-100" />)}</div>
        ) : !jobs.length ? (
          <EmptyState title="No job openings found" message={error || "Create a requisition or adjust your filters to see job openings."} action={canManageJobs ? "Create job opening" : ""} onAction={() => setShowJobForm(true)} />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>{["Job", "Department", "Hiring manager", "Type / workplace", "Deadline", "Status", "Actions"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs.map((job) => {
                    const isHiringManager = job.hiringManager?._id === user?._id
                    return (
                      <tr key={job._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-4">
                          <button onClick={() => setJobDetails(job)} className="text-left">
                            <span className="block text-sm font-semibold text-slate-800">{job.title}</span>
                            <span className="text-[11px] text-slate-400">{job.jobId} · {job.vacancies} vacanc{job.vacancies === 1 ? "y" : "ies"}</span>
                          </button>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-600">{job.department?.name || "—"}</td>
                        <td className="px-4 py-4 text-xs text-slate-600">{job.hiringManager?.name || "—"}</td>
                        <td className="px-4 py-4 text-xs text-slate-600">{job.employmentType}<br /><span className="text-slate-400">{job.workplace}</span></td>
                        <td className="px-4 py-4 text-xs text-slate-600">{formatIndiaDate(job.applicationDeadline)}</td>
                        <td className="px-4 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass(job.status)}`}>{job.status}</span>
                          {job.status === "Pending Approval" && isHiringManager && <span className="ml-1 rounded-full bg-orange-50 px-2 py-1 text-[10px] text-orange-700">Manager review</span>}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            <button onClick={() => setJobDetails(job)} title="View details" className="rounded-lg border border-slate-200 p-2 text-slate-600"><Eye size={14} /></button>
                            {canManageJobs && !["Archived", "Closed"].includes(job.status) && <button onClick={() => { setEditingJob(job); setShowJobForm(true) }} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">Edit</button>}
                            {canManageJobs && ["Draft", "Closed"].includes(job.status) && <button onClick={() => performJobAction(job, "Submit")} disabled={busy} className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700">Submit</button>}
                            {isManager && isHiringManager && job.status === "Pending Approval" && job.managerApproval === "Pending" && (
                              <>
                                <button onClick={() => performJobAction(job, "Manager approve")} disabled={busy} className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">Approve</button>
                                <button onClick={() => performJobAction(job, "Manager reject")} disabled={busy} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700">Reject</button>
                              </>
                            )}
                            {canManageJobs && job.status === "Pending Approval" && job.managerApproval === "Approved" && (
                              <>
                                <button onClick={() => performJobAction(job, "Approve requisition")} disabled={busy} className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">Final approve</button>
                                <button onClick={() => performJobAction(job, "Reject requisition")} disabled={busy} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700">Reject</button>
                              </>
                            )}
                            {canManageJobs && job.status === "Open" && <button onClick={() => performJobAction(job, "Close")} disabled={busy} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600">Close</button>}
                            {canManageJobs && job.status === "Closed" && job.approvalStatus === "Approved" && <button onClick={() => performJobAction(job, "Open")} disabled={busy} className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700">Reopen</button>}
                            {canManageJobs && !["Archived", "Open"].includes(job.status) && <button onClick={() => showConfirmation({ title: "Archive job opening?", message: "This job will be removed from open listings. Existing candidate records will be retained.", action: () => performJobAction(job, "Archive") })} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" title="Archive job"><Archive size={14} /></button>}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pager page={page} totalPages={totalPages} onChange={setPage} />
          </div>
        )}
      </div>
    )
  }

  function renderCandidates(pipeline = false) {
    const canAdd = isAdminHr && !pipeline
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{pipeline ? "Hiring pipeline" : activeTab === "My Applications" ? "My applications" : "Candidates"}</h2>
            <p className="mt-1 text-xs text-slate-500">{total} application records · private details are access-scoped</p>
          </div>
          {canAdd && <button onClick={() => { setEditingApplication(null); setShowCandidateForm(true) }} disabled={!candidateJobs.length} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><UserPlus size={16} /> Add candidate</button>}
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search candidate, email, skill..." className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500" />
          </div>
          <select className={selectClass} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All stages</option>{candidateStages.map((stage) => <option key={stage}>{stage}</option>)}
          </select>
          <select className={selectClass} value={jobFilter} onChange={(event) => setJobFilter(event.target.value)}>
            <option value="">All positions</option>{jobs.map((job) => <option key={job._id} value={job._id}>{job.title}</option>)}
          </select>
          <select className={selectClass} value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value)}>
            <option value="">All sources</option>{candidateSources.map((source) => <option key={source}>{source}</option>)}
          </select>
          <button onClick={() => setSortOrder((value) => value === "desc" ? "asc" : "desc")} aria-label="Toggle candidate sorting" className="rounded-xl border border-slate-200 bg-white px-3 text-slate-600">
            {sortOrder === "desc" ? <ArrowDownWideNarrow size={17} /> : <ArrowUpWideNarrow size={17} />}
          </button>
          {pipeline && (
            <div className="flex rounded-xl border border-slate-200 bg-white p-1">
              <button onClick={() => setView("board")} aria-label="Board view" className={`rounded-lg p-2 ${view === "board" ? "bg-blue-600 text-white" : "text-slate-500"}`}><LayoutGrid size={16} /></button>
              <button onClick={() => setView("list")} aria-label="List view" className={`rounded-lg p-2 ${view === "list" ? "bg-blue-600 text-white" : "text-slate-500"}`}><List size={16} /></button>
            </div>
          )}
        </div>
        {loading ? (
          pipeline && view === "board"
            ? <div className="grid min-w-[1200px] grid-cols-4 gap-3">{[1, 2, 3, 4].map((item) => <div key={item} className="h-96 animate-pulse rounded-2xl bg-slate-100" />)}</div>
            : <div className="space-y-3">{[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div>
        ) : !applications.length ? (
          <EmptyState title="No candidates found" message={error || "Adjust filters or add a candidate to start building the pipeline."} action={canAdd && candidateJobs.length ? "Add candidate" : ""} onAction={() => setShowCandidateForm(true)} />
        ) : pipeline && view === "board" ? (
          <>
            <Suspense fallback={<div role="status" className="h-96 animate-pulse rounded-2xl bg-slate-100">Loading hiring board...</div>}>
              <RecruitmentBoard
                applications={applications}
                onOpen={setCandidateDrawerId}
                onStatusChange={requestStatusChange}
                disabled={busy || role === "Employee"}
              />
            </Suspense>
            <Pager page={page} totalPages={totalPages} onChange={setPage} />
          </>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>{["Candidate", "Position", "Experience / skills", "Source", "Applied", "Stage"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {applications.map((application) => (
                    <tr key={application._id} className="cursor-pointer hover:bg-slate-50" onClick={() => setCandidateDrawerId(application._id)}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {application.candidate?.photo ? <img src={application.candidate.photo} alt="" className="h-9 w-9 rounded-full object-cover" /> : <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">{initials(application.candidate?.name)}</div>}
                          <div><p className="text-sm font-semibold text-slate-800">{application.candidate?.name}</p><p className="text-[11px] text-slate-400">{application.candidate?.email}</p></div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{application.job?.title}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{application.candidate?.experience || 0} years<br /><span className="text-slate-400">{(application.candidate?.skills || []).slice(0, 3).join(", ")}</span></td>
                      <td className="px-4 py-3 text-xs text-slate-600">{application.source}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{formatIndiaDate(application.applicationDate)}</td>
                      <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass(application.status)}`}>{application.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page} totalPages={totalPages} onChange={setPage} />
          </div>
        )}
      </div>
    )
  }

  function renderInterviews() {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold text-slate-900">Interview schedule</h2><p className="mt-1 text-xs text-slate-500">All times shown in Asia/Kolkata (IST)</p></div>
          <div className="flex gap-2">
            <button onClick={() => setListInterviews((value) => !value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600">{listInterviews ? "Calendar view" : "Agenda view"}</button>
            {isAdminHr && <button onClick={() => setShowInterviewForm(true)} disabled={optionsLoading} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Plus size={16} /> Schedule interview</button>}
          </div>
        </div>
        {loading ? <div className="h-80 animate-pulse rounded-2xl bg-slate-100" /> : listInterviews ? (
          <div className="space-y-3">
            {!interviews.length ? <EmptyState title="No interviews scheduled" message="Scheduled interviews will appear here." /> : interviews.map((interview) => (
              <article key={interview._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-700"><CalendarDays size={18} /></div>
                  <div><p className="text-sm font-bold text-slate-800">{interview.application?.candidate?.name} · {interview.application?.job?.title}</p><p className="mt-1 text-xs text-slate-500">{interview.round} · {interview.mode} · {interview.durationMinutes} min</p><p className="mt-1 text-xs font-semibold text-blue-700">{formatIndiaDateTime(interview.startsAt)}</p><p className="mt-1 text-[11px] text-slate-400">Interviewers: {interview.interviewers?.map((item) => item.name).join(", ")}</p></div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass(interview.status)}`}>{interview.status}</span>
                  {isAdminHr && interview.status === "Scheduled" && <>
                    <button onClick={() => { setRescheduleInterview(interview); setRescheduleValue(toIndiaDateTimeInput(interview.startsAt)) }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">Reschedule</button>
                    <button onClick={() => showConfirmation({ title: "Cancel interview?", message: `Cancel the interview with ${interview.application?.candidate?.name}?`, action: () => updateInterviewAction(interview, "Cancel") })} className="rounded-lg border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-600">Cancel</button>
                  </>}
                  {(isAdminHr || isManager) && interview.status !== "Cancelled" && <button onClick={() => setFeedbackInterview(interview)} className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">{interview.feedback ? "Update feedback" : "Add feedback"}</button>}
                  {interview.mode === "Online" && interview.meetingLink && <a href={interview.meetingLink} target="_blank" rel="noreferrer" className="rounded-lg border border-blue-100 px-3 py-2 text-xs font-semibold text-blue-700">Meeting link</a>}
                  {interview.mode === "Offline" && interview.location && <span className="text-xs text-slate-500">{interview.location}</span>}
                </div>
                {interview.feedback && <p className="w-full rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{interview.feedback} <strong className="ml-1 text-slate-700">{interview.rating}/5</strong></p>}
              </article>
            ))}
          </div>
        ) : (
          <InterviewCalendar interviews={interviews} month={month} setMonth={setMonth} />
        )}
      </div>
    )
  }

  function renderOffers() {
    const managerReview = isManager
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold text-slate-900">{managerReview ? "Offers for approval" : "Offer management"}</h2><p className="mt-1 text-xs text-slate-500">{managerReview ? "Review offers assigned to you as reporting manager." : "Create, review, preview and record candidate offer decisions."}</p></div>
          {isAdminHr && <button onClick={() => setShowOfferForm(true)} disabled={optionsLoading} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Plus size={16} /> Create offer</button>}
        </div>
        {loading ? <div className="space-y-3">{[1, 2, 3].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl bg-slate-100" />)}</div> : !offers.length ? (
          <EmptyState title={managerReview ? "No offer approvals" : "No offers yet"} message={managerReview ? "Offers routed to you for approval will appear here." : "Create an offer after a candidate reaches a qualifying stage."} />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr>{["Candidate", "Designation", "Department", "Annual salary", "Joining", "Expiry", "Status", "Actions"].map((item) => <th key={item} className="px-4 py-3 font-semibold">{item}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {offers.map((offer) => (
                    <tr key={offer._id}>
                      <td className="px-4 py-4"><p className="text-sm font-semibold text-slate-800">{offer.application?.candidate?.name}</p><p className="text-[11px] text-slate-400">{offer.application?.candidate?.candidateId} · {offer.application?.candidate?.email}</p></td>
                      <td className="px-4 py-4 text-xs text-slate-600">{offer.designation}</td>
                      <td className="px-4 py-4 text-xs text-slate-600">{offer.department?.name}</td>
                      <td className="px-4 py-4 text-xs font-semibold text-slate-700">{currency(offer.salary)}</td>
                      <td className="px-4 py-4 text-xs text-slate-600">{formatIndiaDate(offer.joiningDate)}</td>
                      <td className="px-4 py-4 text-xs text-slate-600">{formatIndiaDate(offer.expiresAt)}</td>
                      <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass(offer.status)}`}>{offer.status}</span></td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {isAdminHr && <button onClick={() => setPreviewOffer(offer)} title="Preview offer letter" className="rounded-lg border border-slate-200 p-2 text-blue-700"><Eye size={14} /></button>}
                          {managerReview && offer.managerApproval === "Pending" && <>
                            <button onClick={() => performOfferAction(offer, "Manager approve")} className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">Approve</button>
                            <button onClick={() => showConfirmation({ title: "Reject this offer?", message: `Reject the offer for ${offer.application?.candidate?.name}?`, action: () => performOfferAction(offer, "Manager reject") })} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700">Reject</button>
                          </>}
                          {isAdminHr && offer.status === "Pending Approval" && offer.managerApproval === "Approved" && <>
                            <button onClick={() => performOfferAction(offer, "Approve")} className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">Approve</button>
                            <button onClick={() => performOfferAction(offer, "Reject")} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700">Reject</button>
                          </>}
                          {isAdminHr && offer.status === "Draft" && offer.approvalStatus === "Rejected" && <button onClick={() => performOfferAction(offer, "Resubmit")} className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700">Resubmit</button>}
                          {isAdminHr && offer.status === "Approved" && <>
                            <button onClick={() => showConfirmation({ title: "Record offer acceptance?", message: "Confirm that the candidate accepted this offer. This records the candidate's response in HRMS and does not send an email.", action: () => performOfferAction(offer, "Accepted") })} className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">Accepted</button>
                            <button onClick={() => showConfirmation({ title: "Record offer decline?", message: "Confirm that the candidate declined this offer.", action: () => performOfferAction(offer, "Declined") })} className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700">Declined</button>
                          </>}
                          {isAdminHr && offer.status === "Accepted" && <button onClick={() => showConfirmation({ title: "Convert candidate to employee?", message: "This creates an inactive employee account and attempts to email a private activation link and OTP to the candidate. Confirm that you are authorized to proceed.", action: () => performOfferAction(offer, "Convert") })} className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white">Convert to employee</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!managerReview && <Pager page={page} totalPages={totalPages} onChange={setPage} />}
          </div>
        )}
      </div>
    )
  }

  const pageTitle = activeTab === "Overview" || activeTab === "Analytics"
    ? "Recruitment Overview"
    : activeTab === "Hiring Pipeline"
      ? "Hiring Pipeline"
      : activeTab

  return (
    <div className={`space-y-5 ${darkMode ? "recruitment-dark text-slate-100" : "text-slate-800"}`}>
      <section className="overflow-hidden rounded-2xl bg-[#0B1B36] text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-7">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-white/10 p-3"><BriefcaseBusiness size={24} /></div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">Talent acquisition</p>
              <h1 className="mt-1 text-xl font-bold">{pageTitle}</h1>
              <p className="mt-1 text-xs text-slate-300">
                {isAdminHr ? "Manage requisitions, candidate journeys and hiring outcomes." : isManager ? "Review department requisitions and candidates assigned to you." : "Explore approved internal job opportunities and your applications."}
              </p>
            </div>
          </div>
          <button onClick={refreshData} disabled={loading} aria-label="Refresh recruitment data" className="rounded-xl border border-white/15 p-2.5 text-white hover:bg-white/10 disabled:opacity-50">
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-white/10 px-3 py-2 sm:px-5">
          {tabs.map((tab) => {
            const name = tab[0]
            const icon = createElement(tab[1], { size: 15 })
            return (
              <button key={name} onClick={() => { setActiveTab(name); setSearch(""); setStatusFilter(""); setJobFilter(""); setSourceFilter("") }} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${activeTab === name ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}>
                {icon}{name}
              </button>
            )
          })}
        </nav>
      </section>

      {activeTab === "Overview" || activeTab === "Analytics" ? (
        <Suspense fallback={<div role="status" className="min-h-64 animate-pulse rounded-2xl bg-slate-100">Loading recruitment analytics...</div>}>
          <RecruitmentOverview data={overview} loading={loading} />
        </Suspense>
      ) : activeTab === "Job Openings" ? (
        renderJobOpenings()
      ) : activeTab === "Candidates" || activeTab === "My Applications" ? (
        renderCandidates(false)
      ) : activeTab === "Hiring Pipeline" ? (
        renderCandidates(true)
      ) : activeTab === "Interviews" ? (
        renderInterviews()
      ) : activeTab === "Offers" ? (
        renderOffers()
      ) : (
        <EmptyState title="Recruitment view unavailable" message="Choose a recruitment section from the navigation." />
      )}

      {showJobForm && (
        <Modal title={editingJob ? "Edit job opening" : "Create job opening"} onClose={() => { setShowJobForm(false); setEditingJob(null) }} wide>
          {optionsLoading ? <p className="py-8 text-center text-sm text-slate-500">Loading departments and hiring managers...</p> : <JobForm initial={editingJob} departments={departments} managers={managers} onSubmit={submitJob} onClose={() => { setShowJobForm(false); setEditingJob(null) }} busy={busy} />}
        </Modal>
      )}
      {showCandidateForm && (
        <Modal title={editingApplication ? "Edit candidate profile" : "Add candidate"} onClose={() => { setShowCandidateForm(false); setEditingApplication(null) }} wide>
          {editingApplication ? <CandidateForm initial={editingApplication} jobs={jobs} onSubmit={submitCandidate} onClose={() => { setShowCandidateForm(false); setEditingApplication(null) }} busy={busy} /> : (
            optionsLoading && !candidateJobs.length ? <p className="py-8 text-center text-sm text-slate-500">Loading eligible job openings...</p> :
              candidateJobs.length ? <CandidateForm jobs={candidateJobs} onSubmit={submitCandidate} onClose={() => setShowCandidateForm(false)} busy={busy} /> :
                <p className="py-8 text-center text-sm text-slate-500">There are no approved open positions available for candidate applications.</p>
          )}
        </Modal>
      )}
      {showInterviewForm && (
        <Modal title="Schedule interview" onClose={() => setShowInterviewForm(false)}>
          <InterviewForm applications={applications} interviewers={interviewers} onSubmit={saveInterview} onClose={() => setShowInterviewForm(false)} busy={busy} />
        </Modal>
      )}
      {showOfferForm && (
        <Modal title="Create offer" onClose={() => setShowOfferForm(false)}>
          <OfferForm applications={applications} departments={departments} managers={managers} onSubmit={createOffer} onClose={() => setShowOfferForm(false)} busy={busy} />
        </Modal>
      )}
      {feedbackInterview && (
        <Modal title={`Interview feedback · ${feedbackInterview.application?.candidate?.name}`} onClose={() => setFeedbackInterview(null)}>
          <FeedbackForm onSubmit={submitFeedback} onCancel={() => setFeedbackInterview(null)} busy={busy} />
        </Modal>
      )}
      {rescheduleInterview && (
        <Modal title="Reschedule interview" onClose={() => setRescheduleInterview(null)}>
          <form onSubmit={(event) => {
            event.preventDefault()
            updateInterviewAction(rescheduleInterview, "Reschedule", fromIndiaDateTimeInput(rescheduleValue))
          }} className="space-y-4">
            <p className="text-sm text-slate-600">{rescheduleInterview.application?.candidate?.name} · {rescheduleInterview.round}</p>
            <label className="block text-xs font-semibold text-slate-600">New date and time (Asia/Kolkata)
              <input type="datetime-local" required value={rescheduleValue} onChange={(event) => setRescheduleValue(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
            </label>
            <button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving..." : "Save new schedule"}</button>
          </form>
        </Modal>
      )}
      {jobDetails && (
        <Modal title={`${jobDetails.jobId} · ${jobDetails.title}`} onClose={() => setJobDetails(null)} wide>
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(jobDetails.status)}`}>{jobDetails.status}</span>
              <span className="text-xs text-slate-500">{jobDetails.employmentType} · {jobDetails.workplace} · {jobDetails.location}</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FieldValue label="Department" value={jobDetails.department?.name} />
              <FieldValue label="Hiring manager" value={jobDetails.hiringManager?.name} />
              <FieldValue label="Application deadline" value={formatIndiaDate(jobDetails.applicationDeadline)} />
              <FieldValue label="Experience" value={`${jobDetails.minimumExperience}–${jobDetails.maximumExperience} years`} />
              <FieldValue label="Salary range" value={`${currency(jobDetails.minimumSalary)} – ${currency(jobDetails.maximumSalary)}`} />
              <FieldValue label="Vacancies" value={jobDetails.vacancies} />
              <FieldValue label="Manager approval" value={jobDetails.managerApproval} />
              <FieldValue label="HR approval" value={jobDetails.approvalStatus} />
            </div>
            <div><h3 className="text-xs font-bold uppercase text-slate-500">Required skills</h3><div className="mt-2 flex flex-wrap gap-2">{(jobDetails.requiredSkills || []).map((skill) => <span key={skill} className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">{skill}</span>)}</div></div>
            <div><h3 className="text-xs font-bold uppercase text-slate-500">Job description</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{jobDetails.description}</p></div>
          </div>
        </Modal>
      )}
      {candidateDrawerId && (
        <Suspense fallback={<div role="status" className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 text-sm text-white">Loading candidate details...</div>}>
          <CandidateDrawer
            applicationId={candidateDrawerId}
            user={user}
            onClose={() => setCandidateDrawerId(null)}
            onEdit={(application) => {
              setEditingApplication(application)
              setShowCandidateForm(true)
            }}
            onRefresh={refreshData}
          />
        </Suspense>
      )}
      {previewOffer && (
        <Suspense fallback={<div role="status" className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 text-sm text-white">Loading offer preview...</div>}>
          <OfferPreview offer={previewOffer} onClose={() => setPreviewOffer(null)} />
        </Suspense>
      )}
      {confirmation && (
        <ConfirmDialog
          title={confirmation.title}
          message={confirmation.message}
          confirmLabel="Continue"
          busy={busy}
          onCancel={() => setConfirmation(null)}
          onConfirm={confirmation.action}
        />
      )}
      {finalDecision && (
        <Modal title={finalDecision.status === "Hired" ? "Confirm candidate hire" : "Confirm candidate rejection"} onClose={() => setFinalDecision(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              {finalDecision.status === "Hired"
                ? `Confirm ${finalDecision.application.candidate?.name} has accepted an offer and should be marked hired.`
                : `Confirm ${finalDecision.application.candidate?.name} should be rejected. This action is recorded in candidate history.`}
            </p>
            {finalDecision.status === "Rejected" && <label className="block text-xs font-semibold text-slate-600">Rejection reason<textarea required minLength={1} maxLength={1000} value={finalDecision.rejectionReason} onChange={(event) => setFinalDecision((value) => ({ ...value, rejectionReason: event.target.value }))} className="mt-2 min-h-24 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal" /></label>}
            <div className="flex justify-end gap-3">
              <button onClick={() => setFinalDecision(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
              <button disabled={busy || finalDecision.status === "Rejected" && !finalDecision.rejectionReason.trim()} onClick={() => updateCandidateStatus(finalDecision.application, finalDecision.status, finalDecision.rejectionReason)} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Confirm decision"}</button>
            </div>
          </div>
        </Modal>
      )}
      {activationResult && (
        <Modal title="Employee account created" onClose={() => setActivationResult(null)}>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">{activationResult.employee.name} ({activationResult.employee.employeeId}) now has an inactive employee account.</p>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs font-bold text-amber-900">Private activation link · valid for 24 hours</p>
              <p className="mt-2 break-all text-xs text-amber-800">{activationResult.activationLink}</p>
            </div>
            {activationResult.emailSent === true ? (
              <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
                <p className="text-sm font-bold">Activation Email Sent</p>
                <p className="mt-2 text-xs">The activation link and OTP were accepted by the email service. Check the inbox or spam folder.</p>
              </div>
            ) : (
              <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
                <p className="text-sm font-bold">Email Delivery Not Confirmed</p>
                <p className="mt-2 text-xs">The employee account was created. Check email configuration and regenerate the activation link from Employee Management. Do not convert the candidate again.</p>
              </div>
            )}
            <p className="break-all text-sm text-slate-500">Email: {activationResult.employee.email}</p>
            <p className="text-xs text-slate-500">The OTP is valid for 5 minutes after generation. Share the private link only with the intended employee through an approved secure channel. OTP verification is required.</p>
            <button onClick={copyActivationLink} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><span className="inline-flex items-center gap-2"><Copy size={15} /> Copy activation link</span></button>
            <button type="button" onClick={() => { setActivationResult(null); setActiveMenu?.("Onboarding") }} className="rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-700">Start onboarding separately</button>
            <p className="text-xs text-slate-500">Onboarding is not started automatically. In the onboarding workspace, HR must choose this existing employee and an active template.</p>
            <button type="button" onClick={() => setActivationResult(null)} className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Done</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default Recruitment
 