import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react"
import {
  BadgeCheck,
  Banknote,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileCheck2,
  FileText,
  GraduationCap,
  Laptop,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRoundCheck,
  Users,
  X
} from "lucide-react"
import toast from "react-hot-toast"

import api from "../services/api"
import OnboardingProfileSteps from "../components/onboarding/OnboardingProfileSteps"
import OnboardingTemplateEditor from "../components/onboarding/OnboardingTemplateEditor"

const OnboardingCharts = lazy(() => import("../components/onboarding/OnboardingCharts"))
const OnboardingLetterPreview = lazy(() => import("../components/onboarding/OnboardingLetterPreview"))

const employeeSteps = [
  "Welcome",
  "Personal Information",
  "Address Details",
  "Emergency Contacts",
  "Education",
  "Previous Employment",
  "Bank Information",
  "Documents",
  "Company Policies",
  "Asset Acknowledgement",
  "Training",
  "Final Submission"
]

const officialDocumentTypes = [
  "Joining Letter",
  "Employee Information Form",
  "Onboarding Completion Report",
  "Asset Acknowledgement",
  "Document Verification Summary",
  "Probation Confirmation Letter"
]

const humanResourcesTabs = [
  ["Overview", UserRoundCheck],
  ["New Joiners", Users],
  ["Checklists", ClipboardCheck],
  ["Documents", FileCheck2],
  ["Asset Allocation", Laptop],
  ["Training", GraduationCap],
  ["Probation", CalendarDays],
  ["Policies", ShieldCheck],
  ["Templates", FileText],
  ["Reports", BadgeCheck]
]

const managerTabs = [
  ["Overview", UserRoundCheck],
  ["New Joiners", Users],
  ["Checklists", ClipboardCheck],
  ["Training", GraduationCap],
  ["Probation", CalendarDays],
  ["Reports", BadgeCheck]
]

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"

function Modal({ title, children, onClose, wide = false }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <section className={`max-h-[92vh] w-full ${wide ? "max-w-4xl" : "max-w-xl"} overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-slate-900`}>
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-700 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button>
        </header>
        <div className="p-5">{children}</div>
      </section>
    </div>
  )
}

function StatCard({ title, value, note, icon: Icon, darkMode }) {
  return (
    <article className={`rounded-2xl border p-4 shadow-sm ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value ?? "—"}</p><p className="mt-1 text-[11px] text-slate-400">{note}</p></div>
        <span className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300"><Icon size={18} /></span>
      </div>
    </article>
  )
}

function EmptyState({ title, message, action, onAction }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 px-5 py-14 text-center dark:border-slate-700">
      <UserRoundCheck className="mx-auto text-slate-300 dark:text-slate-600" size={30} />
      <h3 className="mt-3 text-sm font-bold">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{message}</p>
      {action && <button type="button" onClick={onAction} className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">{action}</button>}
    </div>
  )
}

function statusStyle(status, darkMode) {
  const styles = {
    Completed: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    Verified: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    Acknowledged: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    Rejected: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
    "Changes Requested": "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
    "Pending Verification": "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
    "Pending Final Approval": "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300",
    "Under Probation": "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
  }
  return styles[status] || (darkMode ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600")
}

function StatusBadge({ status, darkMode }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyle(status, darkMode)}`}>{status}</span>
}

function dateLabel(value) {
  if (!value) return "—"
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return "—"
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  }).format(date)
}

function Stepper({ activeStep, onSelect, progress, darkMode }) {
  return (
    <section className={`rounded-2xl border p-4 sm:p-5 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>
      <div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Your onboarding journey</p><p className="mt-1 text-sm font-bold">{progress}% complete</p></div><div className="h-2 w-32 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 sm:w-48"><div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} /></div></div>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        {employeeSteps.map((label, index) => (
          <li key={label}>
            <button type="button" onClick={() => onSelect(index)} aria-current={activeStep === index ? "step" : undefined} className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${activeStep === index ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-200" : darkMode ? "border-slate-700 text-slate-400 hover:bg-slate-800" : "border-slate-100 text-slate-500 hover:bg-slate-50"}`}>
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] ${index < activeStep ? "bg-emerald-100 text-emerald-700" : activeStep === index ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500 dark:bg-slate-800"}`}>{index < activeStep ? <Check size={13} /> : index + 1}</span>
              <span className="leading-tight">{label}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

function FileDownloadButton({ path, name, children, onError }) {
  const [busy, setBusy] = useState(false)
  async function download() {
    try {
      setBusy(true)
      const response = await api.get(path, { responseType: "blob" })
      const url = URL.createObjectURL(response.data)
      const anchor = window.document.createElement("a")
      anchor.href = url
      anchor.download = name || "onboarding-document"
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      onError(error.response?.data?.message || "Unable to download this private document")
    } finally {
      setBusy(false)
    }
  }
  return <button type="button" disabled={busy} onClick={download} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-blue-700 disabled:opacity-50 dark:border-slate-700 dark:text-blue-300">{busy ? <LoaderCircle size={14} className="animate-spin" /> : <Download size={14} />}{children || "Download"}</button>
}

function Onboarding({ user, darkMode, setActiveMenu }) {
  const employeeView = user?.role === "Employee"
  const isManager = user?.role === "Manager"
  const [activeTab, setActiveTab] = useState("Overview")
  const [overview, setOverview] = useState(null)
  const [records, setRecords] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")
  const [departmentFilter, setDepartmentFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [options, setOptions] = useState({ employees: [], managers: [], hrUsers: [], departments: [], templates: [] })
  const [templates, setTemplates] = useState([])
  const [policies, setPolicies] = useState([])
  const [courses, setCourses] = useState([])
  const [assets, setAssets] = useState([])
  const [probation, setProbation] = useState([])
  const [meetings, setMeetings] = useState([])
  const [reports, setReports] = useState([])
  const [selectedId, setSelectedId] = useState("")
  const [details, setDetails] = useState(null)
  const [documents, setDocuments] = useState([])
  const [bankDetails, setBankDetails] = useState(null)
  const [bankConfigured, setBankConfigured] = useState(false)
  const [profile, setProfile] = useState({})
  const [activeStep, setActiveStep] = useState(0)
  const [employeeEnrollments, setEmployeeEnrollments] = useState([])
  const [employeePolicies, setEmployeePolicies] = useState([])
  const [employeeAssets, setEmployeeAssets] = useState([])
  const [employeeMeetings, setEmployeeMeetings] = useState([])
  const [myProbation, setMyProbation] = useState([])
  const [modal, setModal] = useState("")
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [busy, setBusy] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [verificationTarget, setVerificationTarget] = useState(null)
  const [letterDocument, setLetterDocument] = useState(null)
  const [generatedDocuments, setGeneratedDocuments] = useState([])
  const [selectedBankDetails, setSelectedBankDetails] = useState(null)
  const [policyAcknowledgements, setPolicyAcknowledgements] = useState([])
  const [probationFeedbackId, setProbationFeedbackId] = useState("")
  const [probationDecisionId, setProbationDecisionId] = useState("")
  const [policyVersionTarget, setPolicyVersionTarget] = useState(null)
  const [policyConfirmations, setPolicyConfirmations] = useState({})
  const [requestedStatus, setRequestedStatus] = useState("")
  const [policyForm, setPolicyForm] = useState({ title: "", description: "", content: "", effectiveDate: "", mandatoryForOnboarding: false })
  const [assetForm, setAssetForm] = useState({ assetId: "", assetName: "", category: "Laptop", employeeId: "", onboardingId: "", condition: "New", requiredAcknowledgement: true, mandatory: true })
  const [meetingForm, setMeetingForm] = useState({ onboardingId: "", topic: "Introduction meeting", startsAt: "", durationMinutes: 30, location: "", meetingLink: "" })
  const [decisionNote, setDecisionNote] = useState("")
  const [bankForm, setBankForm] = useState({ accountHolderName: "", bankName: "", accountNumber: "", confirmAccountNumber: "", ifscCode: "", branchName: "", accountType: "Salary" })

  const tabs = useMemo(() => isManager ? managerTabs : humanResourcesTabs, [isManager])
  const darkClass = darkMode ? "text-slate-100" : "text-slate-800"

  const loadList = useCallback(async () => {
    if (employeeView) return
    try {
      setLoading(true)
      const params = {
        page,
        limit: 10,
        search: search || undefined,
        department: departmentFilter || undefined,
        status: statusFilter || undefined,
        from: dateFrom || undefined,
        to: dateTo || undefined
      }
      const [overviewResponse, listResponse] = await Promise.all([
        api.get("/onboarding/overview", { params }),
        api.get("/onboarding", { params })
      ])
      setOverview(overviewResponse.data)
      const loadedRecords = listResponse.data.onboardings || []
      setRecords(loadedRecords)
      if (!loadedRecords.some((record) => String(record._id) === selectedId)) {
        setSelectedId(loadedRecords[0] ? String(loadedRecords[0]._id) : "")
        setDetails(null)
      }
      setTotalPages(listResponse.data.pagination?.totalPages || 1)
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load onboarding workspace")
    } finally {
      setLoading(false)
    }
  }, [dateFrom, dateTo, departmentFilter, employeeView, page, search, selectedId, statusFilter])

  const loadEmployeePortal = useCallback(async () => {
    if (!employeeView) return
    try {
      setLoading(true)
      const [onboardingResponse, docsResponse, bankResponse, policyResponse, assetResponse, courseResponse, probationResponse, meetingResponse, lettersResponse] = await Promise.allSettled([
        api.get("/onboarding/me"),
        api.get("/onboarding/me/documents"),
        api.get("/onboarding/me/bank-details"),
        api.get("/onboarding/policies"),
        api.get("/onboarding/assets"),
        api.get("/learning/enrollments"),
        api.get("/onboarding/probation"),
        api.get("/onboarding/meetings"),
        api.get("/onboarding/me/letters")
      ])
      const current = onboardingResponse.status === "fulfilled" ? onboardingResponse.value.data : null
      if (onboardingResponse.status === "rejected") throw onboardingResponse.reason
      setDetails(current?.onboarding ? current : null)
      if (current?.onboarding) {
        setSelectedId(String(current.onboarding._id))
        setProfile(current.onboarding.profile || {})
      }
      setDocuments(docsResponse.status === "fulfilled" ? docsResponse.value.data.documents || [] : [])
      setBankDetails(bankResponse.status === "fulfilled" ? bankResponse.value.data.bankDetails : null)
      setBankConfigured(bankResponse.status === "fulfilled" && bankResponse.value.data.configured)
      setEmployeePolicies(policyResponse.status === "fulfilled" ? policyResponse.value.data.policies || [] : [])
      setEmployeeAssets(assetResponse.status === "fulfilled" ? assetResponse.value.data.assets || [] : [])
      setEmployeeEnrollments(courseResponse.status === "fulfilled" ? courseResponse.value.data.enrollments || [] : [])
      setMyProbation(probationResponse.status === "fulfilled" ? probationResponse.value.data.probation || [] : [])
      setEmployeeMeetings(meetingResponse.status === "fulfilled" ? meetingResponse.value.data.meetings || [] : [])
      setGeneratedDocuments(lettersResponse.status === "fulfilled" ? lettersResponse.value.data.documents || [] : [])
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load your onboarding portal")
    } finally {
      setLoading(false)
    }
  }, [employeeView])

  useEffect(() => {
    if (employeeView) loadEmployeePortal()
    else loadList()
  }, [employeeView, loadEmployeePortal, loadList, refresh])

  useEffect(() => {
    if (!selectedId || employeeView) return
    let active = true
    setDetails(null)
    Promise.all([
      api.get(`/onboarding/${selectedId}`),
      api.get(`/onboarding/${selectedId}/activity`)
    ]).then(([detailResponse, timelineResponse]) => {
      if (active) setDetails({ ...detailResponse.data, timeline: timelineResponse.data.events || [] })
    }).catch((error) => {
      if (active) toast.error(error.response?.data?.message || "Unable to load onboarding record")
    })
    return () => { active = false }
  }, [employeeView, selectedId, refresh])

  useEffect(() => {
    if (employeeView || isManager || activeTab !== "Checklists" || !selectedId) return
    let active = true
    api.get(`/onboarding/${selectedId}/letters`).then((response) => {
      if (active) setGeneratedDocuments(response.data.documents || [])
    }).catch((error) => {
      if (active) toast.error(error.response?.data?.message || "Unable to load onboarding document history")
    })
    return () => { active = false }
  }, [activeTab, employeeView, isManager, refresh, selectedId])

  useEffect(() => {
    if (employeeView || isManager) return
    let active = true
    async function loadOptions() {
      const results = await Promise.allSettled([
        api.get("/onboarding/options"),
        api.get("/onboarding/templates"),
        api.get("/onboarding/policies"),
        api.get("/learning/courses", { params: { status: "Published", page: 1, limit: 100 } }),
        api.get("/onboarding/assets"),
        api.get("/onboarding/probation"),
        api.get("/onboarding/meetings"),
          api.get("/onboarding/reports"),
          api.get("/onboarding/policies/acknowledgements")
      ])
      if (!active) return
      if (results[0].status === "fulfilled") setOptions(results[0].value.data)
      else toast.error(results[0].reason.response?.data?.message || "Unable to load onboarding options")
      if (results[1].status === "fulfilled") setTemplates(results[1].value.data.templates || [])
      if (results[2].status === "fulfilled") setPolicies(results[2].value.data.policies || [])
      if (results[3].status === "fulfilled") setCourses(results[3].value.data.courses || [])
      if (results[4].status === "fulfilled") setAssets(results[4].value.data.assets || [])
      if (results[5].status === "fulfilled") setProbation(results[5].value.data.probation || [])
      if (results[6].status === "fulfilled") setMeetings(results[6].value.data.meetings || [])
      if (results[7].status === "fulfilled") setReports(results[7].value.data.reports || [])
      if (results[8].status === "fulfilled") setPolicyAcknowledgements(results[8].value.data.acknowledgements || [])
    }
    loadOptions()
    return () => { active = false }
  }, [employeeView, isManager, refresh])

  useEffect(() => {
    if (!isManager) return
    let active = true
    Promise.allSettled([
      api.get("/onboarding/probation"),
      api.get("/onboarding/meetings")
    ]).then(([probationResponse, meetingResponse]) => {
      if (!active) return
      if (probationResponse.status === "fulfilled") setProbation(probationResponse.value.data.probation || [])
      if (meetingResponse.status === "fulfilled") setMeetings(meetingResponse.value.data.meetings || [])
    })
    return () => { active = false }
  }, [isManager, refresh])

  useEffect(() => {
    if (employeeView || activeTab !== "Documents" || !selectedId) return
    let active = true
    Promise.all([
      api.get(`/onboarding/${selectedId}/documents`),
      api.get(`/onboarding/${selectedId}/bank-details`)
    ]).then(([documentResponse, bankResponse]) => {
      if (!active) return
      setDocuments(documentResponse.data.documents || [])
      setSelectedBankDetails(bankResponse.data.bankDetails || null)
    }).catch((error) => {
      if (active) toast.error(error.response?.data?.message || "Unable to load employee records")
    })
    return () => { active = false }
  }, [activeTab, employeeView, refresh, selectedId])

  useEffect(() => {
    if (employeeView || activeTab !== "Reports") return
    let active = true
    api.get("/onboarding/reports", { params: { department: departmentFilter || undefined } })
      .then((response) => { if (active) setReports(response.data.reports || []) })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || "Unable to load onboarding report") })
    return () => { active = false }
  }, [activeTab, departmentFilter, employeeView, refresh])

  useEffect(() => {
    if (employeeView || activeTab !== "Templates") return
    let active = true
    api.get("/onboarding/templates").then((response) => {
      if (active) setTemplates(response.data.templates || [])
    }).catch((error) => {
      if (active) toast.error(error.response?.data?.message || "Unable to load templates")
    })
    return () => { active = false }
  }, [activeTab, employeeView, refresh])

  useEffect(() => {
    if (employeeView || activeTab !== "Policies") return
    let active = true
    api.get("/onboarding/policies").then((response) => {
      if (active) setPolicies(response.data.policies || [])
    }).catch((error) => {
      if (active) toast.error(error.response?.data?.message || "Unable to load policies")
    })
    return () => { active = false }
  }, [activeTab, employeeView, refresh])

  function showError(error, fallback) {
    toast.error(error.response?.data?.message || fallback)
  }

  async function saveProfile() {
    try {
      setBusy(true)
      await api.patch(`/onboarding/${selectedId}/profile`, { profile })
      toast.success("Draft saved securely")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to save draft")
    } finally {
      setBusy(false)
    }
  }

  async function submitProfile() {
    try {
      setBusy(true)
      await api.patch(`/onboarding/${selectedId}/profile`, { profile })
      await api.post(`/onboarding/${selectedId}/submit`)
      toast.success("Joining form submitted for verification")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Complete the required joining details before submission")
    } finally {
      setBusy(false)
    }
  }

  async function uploadDocument(file, category, expiryDate = "") {
    if (!file || !selectedId) return
    const formData = new FormData()
    formData.append("file", file)
    formData.append("category", category)
    if (expiryDate) formData.append("expiryDate", expiryDate)
    try {
      setBusy(true)
      setUploadProgress(0)
      const response = await api.post(`/onboarding/${selectedId}/documents`, formData, {
        onUploadProgress: (event) => {
          if (event.total) setUploadProgress(Math.round((event.loaded / event.total) * 100))
        }
      })
      setDocuments((current) => [
        ...current.filter((item) => item.category !== category),
        response.data.document
      ].sort((a, b) => a.category.localeCompare(b.category)))
      toast.success("Private document uploaded")
    } catch (error) {
      showError(error, "Unable to upload document")
    } finally {
      setBusy(false)
      setUploadProgress(0)
    }
  }

  async function saveBankDetails(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    try {
      setBusy(true)
      const response = await api.post("/onboarding/me/bank-details", data, {
        onUploadProgress: (event) => {
          if (event.total) setUploadProgress(Math.round((event.loaded / event.total) * 100))
        }
      })
      setBankDetails(response.data.bankDetails)
      setBankForm({ accountHolderName: "", bankName: "", accountNumber: "", confirmAccountNumber: "", ifscCode: "", branchName: "", accountType: "Salary" })
      form.reset()
      toast.success("Bank details submitted securely")
    } catch (error) {
      showError(error, "Unable to submit bank details")
    } finally {
      setBusy(false)
      setUploadProgress(0)
    }
  }

  async function createOnboarding(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(form.entries())
    try {
      setBusy(true)
      const response = await api.post("/onboarding", {
        employeeId: values.employeeId,
        templateId: values.templateId,
        reportingManager: values.reportingManager || null,
        mentor: values.mentor || null,
        departmentHead: values.departmentHead || null,
        hrRepresentative: values.hrRepresentative || null,
        recruitmentOfferId: values.recruitmentOfferId || null
      })
      toast.success("Onboarding initiated")
      setSelectedId(String(response.data.onboarding._id))
      setModal("")
      setActiveTab("Checklists")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to initiate onboarding")
    } finally {
      setBusy(false)
    }
  }

  async function saveTemplate(values) {
    try {
      setBusy(true)
      if (editingTemplate?._id) {
        await api.put(`/onboarding/templates/${editingTemplate._id}`, values)
        toast.success("Onboarding template updated")
      } else {
        await api.post("/onboarding/templates", values)
        toast.success("Template created; activate it when ready")
      }
      setModal("")
      setEditingTemplate(null)
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to save template")
    } finally {
      setBusy(false)
    }
  }

  async function changeTemplateStatus(template) {
    try {
      await api.patch(`/onboarding/templates/${template._id}/status`, { active: !template.active })
      toast.success(`Template ${template.active ? "deactivated" : "activated"}`)
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to change template status")
    }
  }

  async function createPolicy(event) {
    event.preventDefault()
    try {
      setBusy(true)
      const data = new FormData(event.currentTarget)
      data.set("mandatoryForOnboarding", String(policyForm.mandatoryForOnboarding))
      await api.post("/onboarding/policies", data)
      toast.success("Company policy created")
      setModal("")
      setPolicyForm({ title: "", description: "", content: "", effectiveDate: "", mandatoryForOnboarding: false })
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to create policy")
    } finally {
      setBusy(false)
    }
  }

  async function createAsset(event) {
    event.preventDefault()
    try {
      setBusy(true)
      await api.post("/onboarding/assets", assetForm)
      toast.success("Asset request created")
      setModal("")
      setAssetForm({ assetId: "", assetName: "", category: "Laptop", employeeId: "", onboardingId: "", condition: "New", requiredAcknowledgement: true, mandatory: true })
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to allocate asset")
    } finally {
      setBusy(false)
    }
  }

  async function updateAsset(asset, status) {
    try {
      await api.patch(`/onboarding/assets/${asset._id}/status`, { status, confirm: status === "Returned", remarks: status === "Returned" ? "Returned to inventory" : "" })
      toast.success(`Asset status changed to ${status}`)
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to update asset")
    }
  }

  async function acknowledgeAsset(asset) {
    try {
      await api.post(`/onboarding/assets/${asset._id}/acknowledge`, { confirm: true })
      toast.success("Asset receipt acknowledged")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to acknowledge asset")
    }
  }

  async function updateChecklist(task, status) {
    try {
      const reason = status === "Not Applicable"
        ? window.prompt("Document the reason for waiving this task:")
        : ""
      if (status === "Not Applicable" && !reason) return
      await api.patch(`/onboarding/${selectedId}/checklist/${task._id}`, { status, reason })
      toast.success("Checklist task updated")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to update checklist task")
    }
  }

  async function linkTask(task) {
    try {
      await api.post(`/onboarding/${selectedId}/checklist/${task._id}/link-task`)
      toast.success("Task linked to existing Task Management")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to link task")
    }
  }

  async function updateOnboardingStatus(status, confirm = false, note = "") {
    try {
      setBusy(true)
      await api.patch(`/onboarding/${selectedId}/status`, { status, confirm, note })
      toast.success(`Onboarding moved to ${status}`)
      setModal("")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to update onboarding status")
    } finally {
      setBusy(false)
    }
  }

  async function verifyDocument(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(form.entries())
    try {
      setBusy(true)
      await api.patch(`/onboarding/documents/${verificationTarget.document._id}/verify`, {
        status: values.status,
        remarks: values.remarks,
        version: verificationTarget.version
      })
      toast.success("Document review saved")
      setVerificationTarget(null)
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to verify document")
    } finally {
      setBusy(false)
    }
  }

  async function verifyBank(status) {
    try {
      const remarks = status === "Verified" ? "" : window.prompt(`Reason for ${status.toLowerCase()}:`)
      if (status !== "Verified" && !remarks) return
      await api.patch(`/onboarding/${selectedId}/bank-details/verify`, { status, remarks })
      const response = await api.get(`/onboarding/${selectedId}/bank-details`)
      setSelectedBankDetails(response.data.bankDetails)
      toast.success(`Bank details marked ${status.toLowerCase()}`)
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to verify bank details")
    }
  }

  async function acknowledgePolicy(policy) {
    if (!policyConfirmations[policy._id]) return
    try {
      await api.post(`/onboarding/policies/${policy._id}/acknowledge`, { confirm: true })
      setPolicyConfirmations((current) => ({ ...current, [policy._id]: false }))
      toast.success("Policy acknowledgement recorded")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to record acknowledgement")
    }
  }

  async function scheduleMeeting(event) {
    event.preventDefault()
    try {
      setBusy(true)
      const startsAt = meetingForm.startsAt
        ? new Date(`${meetingForm.startsAt}:00+05:30`).toISOString()
        : ""
      await api.post("/onboarding/meetings", { ...meetingForm, startsAt })
      toast.success("Introduction meeting scheduled")
      setModal("")
      setMeetingForm({ onboardingId: "", topic: "Introduction meeting", startsAt: "", durationMinutes: 30, location: "", meetingLink: "" })
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to schedule meeting")
    } finally {
      setBusy(false)
    }
  }

  async function submitProbationFeedback(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    try {
      setBusy(true)
      await api.patch(`/onboarding/probation/${probationFeedbackId}/feedback`, { feedback: data.get("feedback") })
      toast.success("Probation feedback saved")
      setModal("")
      setProbationFeedbackId("")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to save probation feedback")
    } finally {
      setBusy(false)
    }
  }

  async function makeProbationDecision(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const action = data.get("action")
    try {
      setBusy(true)
      await api.post(`/onboarding/probation/${probationDecisionId}/decision`, {
        action,
        extensionDays: Number(data.get("extensionDays")),
        note: data.get("note"),
        confirm: true
      })
      toast.success(`Probation ${action.toLowerCase()} decision recorded`)
      setModal("")
      setProbationDecisionId("")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to record probation decision")
    } finally {
      setBusy(false)
    }
  }

  async function saveGoal(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    try {
      setBusy(true)
      await api.post(`/onboarding/${selectedId}/goals`, Object.fromEntries(data.entries()))
      toast.success("Initial goal assigned")
      setModal("")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to add onboarding goal")
    } finally {
      setBusy(false)
    }
  }

  async function createOfficialDocument(type) {
    if (!window.confirm(`Issue the official ${type.toLowerCase()} for this employee?`)) return
    try {
      setBusy(true)
      const response = await api.post(`/onboarding/${selectedId}/letters`, { type, confirm: true })
      setLetterDocument(response.data.document)
      await loadLetters()
      toast.success("Authorized PDF document prepared")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to issue document")
    } finally {
      setBusy(false)
    }
  }

  async function loadLetters() {
    try {
      const response = await api.get(employeeView ? "/onboarding/me/letters" : `/onboarding/${selectedId}/letters`)
      setGeneratedDocuments(response.data.documents || [])
    } catch (error) {
      showError(error, "Unable to load document history")
    }
  }

  async function previewLetter(document) {
    if (!document.snapshot) {
      try {
        const response = await api.get(employeeView ? "/onboarding/me/letters" : `/onboarding/${selectedId}/letters`)
        const fullDocument = response.data.documents.find((item) => item._id === document._id)
        if (fullDocument) setLetterDocument(fullDocument)
        else toast.error("Document details are unavailable")
      } catch (error) {
        showError(error, "Unable to load document preview")
      }
    } else setLetterDocument(document)
  }

  async function updateGoal(goal, status) {
    try {
      await api.patch(`/onboarding/${selectedId}/goals/${goal._id}`, { status })
      toast.success("Goal updated")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to update onboarding goal")
    }
  }

  async function exportReport() {
    const rows = reports
    if (!rows.length) return toast.error("There are no onboarding records to export")
    const columns = ["onboardingNumber", "employeeId", "employee", "department", "designation", "joiningDate", "status", "progressPercentage", ...(!isManager ? ["pendingDocuments"] : []), "pendingTraining"]
    const csv = [
      columns.join(","),
      ...rows.map((row) => columns.map((key) => `"${String(row[key] ?? "").replaceAll('"', '""')}"`).join(","))
    ].join("\r\n")
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    const anchor = window.document.createElement("a")
    anchor.href = url
    anchor.download = "vividnex-onboarding-report.csv"
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function openCreateOnboarding() {
    if (!options.templates?.length) {
      toast.error("Create and activate an onboarding template before starting an onboarding")
      setActiveTab("Templates")
      return
    }
    setModal("create-onboarding")
  }

  function renderOverview() {
    const metrics = overview?.metrics || {}
    const filterClass = `${inputClass} sm:w-auto`
    return (
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total new joiners" value={metrics.totalNewJoiners} note="Active and completed onboarding records" icon={Users} darkMode={darkMode} />
          <StatCard title="Joining today" value={metrics.joiningToday} note={`${metrics.joiningThisWeek ?? 0} joining this week`} icon={CalendarDays} darkMode={darkMode} />
          <StatCard title="Onboarding in progress" value={metrics.onboardingInProgress} note={`${metrics.completedOnboarding ?? 0} completed`} icon={UserRoundCheck} darkMode={darkMode} />
          <StatCard title="Upcoming joiners" value={metrics.upcomingJoiners} note={`Average completion ${metrics.averageCompletionDays ?? 0} days`} icon={ClipboardCheck} darkMode={darkMode} />
          <StatCard title="Pending documents" value={metrics.pendingDocuments} note={`${metrics.pendingVerification ?? 0} awaiting verification`} icon={FileCheck2} darkMode={darkMode} />
          <StatCard title="Overdue checklist tasks" value={metrics.overdueTasks} note="Mandatory tasks past their due date" icon={BadgeCheck} darkMode={darkMode} />
          <StatCard title="Employees under probation" value={metrics.employeesUnderProbation} note={`${metrics.upcomingProbationReviews ?? 0} reviews due this week`} icon={CalendarDays} darkMode={darkMode} />
          <StatCard title="Completed onboarding" value={metrics.completedOnboarding} note="From verified onboarding records" icon={ShieldCheck} darkMode={darkMode} />
        </div>
        <section className={`flex flex-col gap-2 rounded-2xl border p-3 sm:flex-row sm:flex-wrap ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>
          <select aria-label="Filter by department" className={filterClass} value={departmentFilter} onChange={(event) => { setDepartmentFilter(event.target.value); setPage(1) }}><option value="">All departments</option>{overview?.filters?.departments?.map((item) => <option key={item}>{item}</option>)}</select>
          <select aria-label="Filter by workflow status" className={filterClass} value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}><option value="">All statuses</option>{["Draft", "Invited", "In Progress", "Submitted", "Under Verification", "Changes Requested", "Pending Final Approval", "Completed", "Cancelled"].map((item) => <option key={item}>{item}</option>)}</select>
          <input aria-label="Joining from" type="date" className={filterClass} value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
          <input aria-label="Joining to" type="date" className={filterClass} value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          <button type="button" onClick={loadList} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Search size={15} />Apply filters</button>
        </section>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />}>
          <OnboardingCharts charts={overview?.charts} darkMode={darkMode} />
        </Suspense>
      </div>
    )
  }

  function renderJoiners() {
    const activeTemplates = options.templates || []
    return (
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div><h2 className="text-lg font-bold">New joiners</h2><p className="mt-1 text-xs text-slate-500">Search, filter, and open authorized onboarding records.</p></div>
          {!isManager && <button type="button" onClick={openCreateOnboarding} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} />Start onboarding</button>}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search employee or ID" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} /></div>
          <select className={inputClass} value={departmentFilter} onChange={(event) => { setDepartmentFilter(event.target.value); setPage(1) }}><option value="">All departments</option>{(overview?.filters?.departments || []).map((item) => <option key={item}>{item}</option>)}</select>
          <select className={inputClass} value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}><option value="">All statuses</option>{["Invited", "In Progress", "Submitted", "Under Verification", "Changes Requested", "Pending Final Approval", "Completed", "Cancelled"].map((item) => <option key={item}>{item}</option>)}</select>
        </div>
        {records.length ? (
          <div className={`overflow-hidden rounded-2xl border ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>
            <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm">
              <thead className={darkMode ? "bg-slate-800 text-slate-300" : "bg-slate-50 text-slate-500"}><tr>{["Employee", "Department / role", "Joining date", "Manager", "Status", "Progress", "Action"].map((item) => <th key={item} className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide">{item}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{records.map((record) => (
                <tr key={record._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3"><p className="font-semibold">{record.employee?.name || "Employee"}</p><p className="text-xs text-slate-400">{record.employee?.employeeId} · {record.onboardingNumber}</p></td>
                  <td className="px-4 py-3"><p>{record.department}</p><p className="text-xs text-slate-400">{record.designation}</p></td>
                  <td className="px-4 py-3">{dateLabel(record.joiningDate)}</td>
                  <td className="px-4 py-3">{record.reportingManager?.name || "Unassigned"}</td>
                  <td className="px-4 py-3"><StatusBadge status={record.status} darkMode={darkMode} /></td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700"><div className="h-full bg-blue-600" style={{ width: `${record.progressPercentage || 0}%` }} /></div><span className="text-xs">{record.progressPercentage || 0}%</span></div></td>
                  <td className="px-4 py-3"><button type="button" onClick={() => { setSelectedId(String(record._id)); setActiveTab("Checklists") }} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:border-slate-700 dark:text-blue-300">Open</button></td>
                </tr>
              ))}</tbody>
            </table></div>
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs dark:border-slate-800"><span>Page {page} of {totalPages}</span><div className="flex gap-2"><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40 dark:border-slate-700" aria-label="Previous page"><ChevronLeft size={15} /></button><button disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40 dark:border-slate-700" aria-label="Next page"><ChevronRight size={15} /></button></div></div>
          </div>
        ) : loading ? <div role="status" className="h-48 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" /> : <EmptyState title="No onboarding records" message={activeTemplates.length ? "Start onboarding for an existing employee to create the first record." : "Create and activate a reusable template before starting onboarding."} action={!isManager && !activeTemplates.length ? "Create template" : undefined} onAction={() => setActiveTab("Templates")} />}
      </div>
    )
  }

  function renderEmployeePortal() {
    const onboarding = details?.onboarding
    if (!onboarding) return (
      <div className="mx-auto max-w-3xl py-10"><div className="mb-6 rounded-3xl bg-gradient-to-br from-[#0B1B36] to-blue-700 p-7 text-white sm:p-10"><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">VividNex · People Experience</p><h1 className="mt-2 text-3xl font-bold">Welcome, {user?.name}</h1><p className="mt-3 max-w-xl text-sm text-blue-100">Your onboarding journey will appear here after Human Resources initiates your employee record.</p></div><EmptyState title="No onboarding has been initiated" message="Contact your HR representative if you expected an onboarding invitation." /></div>
    )
    const employee = onboarding.employee || {}
    const manager = onboarding.reportingManager || {}
    const mentor = onboarding.mentor || {}
    const progress = details.progressPercentage || onboarding.progressPercentage || 0
    const currentStepLabel = employeeSteps[activeStep]
    const profileEditable = ["Invited", "In Progress", "Changes Requested"].includes(onboarding.status)
    const useClass = `rounded-2xl border p-4 sm:p-5 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`

    return (
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1B36] via-[#15315a] to-blue-700 p-6 text-white shadow-lg sm:p-8">
          <img src="/vividnex-logo.jpeg" alt="VividNex" className="absolute right-6 top-6 h-12 w-12 rounded-xl bg-white object-contain p-1" />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">Employee onboarding</p>
          <h1 className="mt-2 max-w-3xl text-2xl font-bold sm:text-3xl">Welcome to VividNex, {employee.name || user.name}</h1>
          <p className="mt-2 max-w-2xl text-sm text-blue-100">Your personalized joining journey, records, and next steps are all in one place.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Employee ID", employee.employeeId],
              ["Designation", onboarding.designation],
              ["Department", onboarding.department],
              ["Joining date", dateLabel(onboarding.joiningDate)]
            ].map(([label, value]) => <div key={label} className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur"><p className="text-[10px] uppercase tracking-wide text-blue-200">{label}</p><p className="mt-1 text-sm font-semibold">{value || "—"}</p></div>)}
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.7fr)]">
          <Stepper activeStep={activeStep} onSelect={setActiveStep} progress={progress} darkMode={darkMode} />
          <section className={useClass}>
            <div className="flex items-center justify-between"><div><p className="text-xs text-slate-500">Onboarding status</p><div className="mt-2"><StatusBadge status={onboarding.status} darkMode={darkMode} /></div></div><div className="relative grid h-16 w-16 place-items-center rounded-full" style={{ background: `conic-gradient(#2563eb ${progress}%, ${darkMode ? "#334155" : "#e2e8f0"} 0)` }}><span className={`grid h-12 w-12 place-items-center rounded-full text-sm font-bold ${darkMode ? "bg-[#111f35]" : "bg-white"}`}>{progress}%</span></div></div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div><p className="text-slate-500">Reporting manager</p><p className="mt-1 font-semibold">{manager.name || "Not assigned"}</p></div>
              <div><p className="text-slate-500">Mentor</p><p className="mt-1 font-semibold">{mentor.name || "Not assigned"}</p></div>
              <div><p className="text-slate-500">HR representative</p><p className="mt-1 font-semibold">{onboarding.hrRepresentative?.name || "VividNex HR"}</p></div>
              <div><p className="text-slate-500">Office location</p><p className="mt-1 font-semibold">{onboarding.officeLocation || "—"}</p></div>
            </div>
          </section>
        </div>

        <section className={useClass}>
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Step {activeStep + 1} of {employeeSteps.length}</p><h2 className={`mt-1 text-lg font-bold ${darkClass}`}>{currentStepLabel}</h2><p className="mt-1 text-xs text-slate-500">{activeStep === 0 ? "Review the next required actions and resume where you left off." : "Information stays in your protected onboarding record and is not saved in browser storage."}</p></div>
            <span className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">Next required step: {employeeSteps.find((_, index) => index > activeStep) || "Final submission"}</span>
          </div>

          {activeStep >= 1 && activeStep <= 5 && (
            <OnboardingProfileSteps step={activeStep} profile={profile} onChange={setProfile} employee={employee} />
          )}

          {activeStep === 0 && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[
                ["Personal details", "Confirm your contact information and employment profile.", UserRoundCheck],
                ["Private documents", "Upload required documents; HR verifies each submission.", FileCheck2],
                ["Policies and training", "Read assigned policies and complete the courses from your LMS.", GraduationCap]
              ].map(([title, description, Icon]) => <div key={title} className="rounded-xl border border-slate-100 p-4 dark:border-slate-700"><Icon className="text-blue-600" size={18} /><h3 className="mt-3 text-sm font-bold">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div>)}
            </div>
          )}

          {activeStep === 6 && (
            <div className="space-y-4">
              {!bankConfigured ? <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"><p className="font-bold">Bank submission is not configured.</p><p className="mt-1 text-xs">HR must set a 32-byte `ONBOARDING_BANK_ENCRYPTION_KEY` in the deployment secret manager. No insecure fallback is used.</p></div> : null}
              {bankDetails && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800"><div><p className="text-sm font-bold">{bankDetails.bankName} · {bankDetails.maskedAccountNumber}</p><p className="mt-1 text-xs text-slate-500">{bankDetails.accountType} · IFSC {bankDetails.ifscCode}</p></div><StatusBadge status={bankDetails.status} darkMode={darkMode} /></div>}
              {bankConfigured && onboarding.active && (
                <form onSubmit={saveBankDetails} autoComplete="off" className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Account holder name *</span><input name="accountHolderName" required autoComplete="off" className={inputClass} value={bankForm.accountHolderName} onChange={(event) => setBankForm({ ...bankForm, accountHolderName: event.target.value })} /></label>
                  <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Bank name *</span><input name="bankName" required autoComplete="off" className={inputClass} value={bankForm.bankName} onChange={(event) => setBankForm({ ...bankForm, bankName: event.target.value })} /></label>
                  <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Account number *</span><input name="accountNumber" type="password" inputMode="numeric" autoComplete="new-password" required className={inputClass} value={bankForm.accountNumber} onChange={(event) => setBankForm({ ...bankForm, accountNumber: event.target.value })} /></label>
                  <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Confirm account number *</span><input name="confirmAccountNumber" type="password" inputMode="numeric" autoComplete="new-password" required className={inputClass} value={bankForm.confirmAccountNumber} onChange={(event) => setBankForm({ ...bankForm, confirmAccountNumber: event.target.value })} /></label>
                  <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">IFSC code *</span><input name="ifscCode" required autoComplete="off" maxLength={11} className={inputClass} value={bankForm.ifscCode} onChange={(event) => setBankForm({ ...bankForm, ifscCode: event.target.value.toUpperCase() })} /></label>
                  <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Branch name</span><input name="branchName" autoComplete="off" className={inputClass} value={bankForm.branchName} onChange={(event) => setBankForm({ ...bankForm, branchName: event.target.value })} /></label>
                  <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Account type *</span><select name="accountType" className={inputClass} value={bankForm.accountType} onChange={(event) => setBankForm({ ...bankForm, accountType: event.target.value })}>{["Savings", "Current", "Salary"].map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Supporting document (PDF, image or Word · 15 MB max) *</span><input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" required={!bankDetails} className={inputClass} /></label>
                  <p className="text-xs text-slate-500 sm:col-span-2">Account numbers are encrypted before database storage and never returned in full. Managers cannot access this information. Do not enter bank details into comments or other fields.</p>
                  <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2"><Banknote size={16} />{busy ? `Submitting ${uploadProgress || ""}%` : "Submit securely for HR verification"}</button>
                </form>
              )}
              {bankDetails && !isManager && <p className="text-xs text-slate-500">HR verification remarks: {bankDetails.verificationRemarks || "No remarks"}</p>}
            </div>
          )}

          {activeStep === 7 && renderDocumentPanel(true)}
          {activeStep === 8 && renderEmployeePolicies()}
          {activeStep === 9 && renderEmployeeAssets()}
          {activeStep === 10 && renderEmployeeTraining()}
          {activeStep === 11 && renderEmployeeFinal()}

          <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-700">
            <button type="button" disabled={activeStep === 0} onClick={() => setActiveStep((value) => Math.max(0, value - 1))} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-40 dark:border-slate-700"><ChevronLeft size={16} />Previous</button>
            <div className="flex gap-2">
              {profileEditable && activeStep > 0 && activeStep <= 5 && <button type="button" disabled={busy} onClick={saveProfile} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold disabled:opacity-50 dark:border-slate-700">{busy ? "Saving..." : "Save as draft"}</button>}
              {activeStep < employeeSteps.length - 1 && <button type="button" onClick={() => setActiveStep((value) => Math.min(employeeSteps.length - 1, value + 1))} className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Continue<ChevronRight size={16} /></button>}
              {activeStep === employeeSteps.length - 1 && profileEditable && <button type="button" disabled={busy} onClick={submitProfile} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Check size={15} />{busy ? "Submitting..." : "Submit joining form"}</button>}
            </div>
          </div>
        </section>

        {employeeMeetings.length > 0 && <section className={useClass}><h2 className="text-sm font-bold">Introduction meetings</h2><div className="mt-3 grid gap-2 md:grid-cols-2">{employeeMeetings.map((meeting) => <div key={meeting._id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><p className="text-sm font-semibold">{meeting.topic}</p><p className="mt-1 text-xs text-slate-500">{dateLabel(meeting.startsAt)} · {new Date(meeting.startsAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })} IST · {meeting.durationMinutes} min</p>{meeting.meetingLink && <a className="mt-2 inline-block text-xs font-semibold text-blue-600" href={meeting.meetingLink} target="_blank" rel="noreferrer">Open meeting link</a>}</div>)}</div></section>}
        {myProbation.length > 0 && <section className={useClass}><h2 className="text-sm font-bold">Probation reviews</h2><div className="mt-3 space-y-2">{myProbation.map((review) => <article key={review._id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">{review.status} · Review due {dateLabel(review.reviewDate)}</p><StatusBadge status={review.status} darkMode={darkMode} /></div>{review.managerComments && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-500">Manager feedback: {review.managerComments}</p>}{review.employeeFeedback && <p className="mt-2 text-xs text-slate-500">Your feedback has been recorded.</p>}{!review.employeeFeedback && <button type="button" onClick={() => { setProbationFeedbackId(review._id); setModal("employee-probation-feedback") }} className="mt-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">Submit employee feedback</button>}</article>)}</div></section>}
        {letterDocument && <Suspense fallback={null}><OnboardingLetterPreview document={letterDocument} onClose={() => setLetterDocument(null)} /></Suspense>}
        {renderEmployeeChecklist()}
        {generatedDocuments.length > 0 && <section className={useClass}><h2 className="text-sm font-bold">Your onboarding documents</h2><div className="mt-3 space-y-2">{generatedDocuments.map((document) => <div key={document._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><div><p className="text-sm font-semibold">{document.type}</p><p className="text-xs text-slate-500">Issued {dateLabel(document.issuedAt)} · {document.documentNumber}</p></div><button type="button" onClick={() => previewLetter(document)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:border-slate-700 dark:text-blue-300">Preview PDF</button></div>)}</div></section>}
      </div>
    )
  }

  function renderDocumentPanel(employeeMode = false) {
    const requirementRows = details?.requirements?.documents || []
    const categories = [...new Set([
      ...(details?.requirements?.documents || []).map((item) => item.category),
      ...(details?.onboarding?.templateSnapshot?.requiredDocuments || []).map((item) => item.category),
      ...documents.map((item) => item.category)
    ])]
    const documentList = documents
    return (
      <div className="space-y-4">
        {employeeMode && requirementRows.length > 0 && <div className="grid gap-2 sm:grid-cols-2">{requirementRows.map((item) => <div key={item.category} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800"><span>{item.category}{item.required ? " · Required" : ""}</span><StatusBadge status={item.status} darkMode={darkMode} /></div>)}</div>}
        {employeeMode && details?.onboarding?.active && (
          <form onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const file = data.get("file"); uploadDocument(file, data.get("category"), data.get("expiryDate")); event.currentTarget.reset() }} className="grid gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700 sm:grid-cols-2">
            <label className="space-y-1"><span className="text-xs font-semibold text-slate-500">Document category</span><select name="category" required className={inputClass}>{categories.map((category) => <option key={category}>{category}</option>)}{categories.length === 0 && <option>Other Authorized Documents</option>}</select></label>
            <label className="space-y-1"><span className="text-xs font-semibold text-slate-500">Expiry date (optional)</span><input name="expiryDate" type="date" className={inputClass} /></label>
            <label className="space-y-1 sm:col-span-2"><span className="text-xs font-semibold text-slate-500">Private document · PDF, image or Word · 15 MB max</span><input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" required className={inputClass} /></label>
            {busy && uploadProgress > 0 && <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 sm:col-span-2"><div className="h-full bg-blue-600 transition-all" style={{ width: `${uploadProgress}%` }} /></div>}
            <button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">{busy ? "Uploading..." : "Upload or replace document"}</button>
          </form>
        )}
        {documentList.length ? <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-700"><table className="w-full min-w-[620px] text-left text-xs"><thead className="bg-slate-50 text-slate-500 dark:bg-slate-800"><tr>{["Category", "Version", "Uploaded", "Expiry", "Status", "Action"].map((item) => <th key={item} className="px-3 py-3 font-bold">{item}</th>)}</tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{documentList.map((document) => <tr key={document._id}><td className="px-3 py-3"><p className="font-semibold">{document.category}</p><p className="mt-1 text-slate-400">{document.versions?.at(-1)?.originalName}</p></td><td className="px-3 py-3">{document.currentVersion}</td><td className="px-3 py-3">{dateLabel(document.versions?.at(-1)?.uploadedAt)}</td><td className="px-3 py-3">{dateLabel(document.expiryDate)}</td><td className="px-3 py-3"><StatusBadge status={document.status} darkMode={darkMode} /></td><td className="px-3 py-3"><div className="flex gap-2"><FileDownloadButton path={`/onboarding/documents/${document._id}/versions/${document.currentVersion}/download`} name={document.versions?.at(-1)?.originalName} onError={(message) => toast.error(message)} />{!employeeMode && <button type="button" onClick={() => { setSelectedId(String(document.onboarding || selectedId)); setVerificationTarget({ document, version: document.currentVersion }) }} className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-blue-700 dark:border-slate-700 dark:text-blue-300">Verify</button>}</div></td></tr>)}</tbody></table></div> : <EmptyState title="No documents uploaded" message={employeeMode ? "Upload the documents requested in your onboarding checklist." : "Select an employee to review their private documents."} />}
      </div>
    )
  }

  function renderEmployeePolicies() {
    return (
      <div className="space-y-3">
        {employeePolicies.length ? employeePolicies.map((policy) => (
          <article key={policy._id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-sm font-bold">{policy.title}</h3><p className="mt-1 text-xs text-slate-500">{policy.description || "Company policy"} · Version {policy.version?.version || policy.currentVersion} · Effective {dateLabel(policy.version?.effectiveDate)}</p></div><StatusBadge status={policy.acknowledged ? "Acknowledged" : "Pending"} darkMode={darkMode} /></div>
            <div className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{policy.version?.content || "Open the attached policy PDF for the complete current policy."}</div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {policy.version?.attachmentName && <FileDownloadButton path={`/onboarding/policies/${policy._id}/versions/${policy.version.version}/download`} name={policy.version.attachmentName} onError={(message) => toast.error(message)} />}
              {!policy.acknowledged && policy.assignedForOnboarding && <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300"><input type="checkbox" checked={Boolean(policyConfirmations[policy._id])} onChange={(event) => setPolicyConfirmations((current) => ({ ...current, [policy._id]: event.target.checked }))} />I have read version {policy.version?.version}</label>}
              {!policy.acknowledged && policy.assignedForOnboarding && <button type="button" disabled={!policyConfirmations[policy._id]} onClick={() => acknowledgePolicy(policy)} className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">Acknowledge</button>}
              {!policy.assignedForOnboarding && <span className="self-center text-xs text-slate-400">For reference only</span>}
              {policy.acknowledgedAt && <span className="self-center text-xs text-slate-400">Acknowledged {dateLabel(policy.acknowledgedAt)}</span>}
            </div>
            <p className="mt-2 text-[10px] text-slate-400">This acknowledgement records that you read the stated policy version; it is not represented as a legally certified electronic signature.</p>
          </article>
        )) : <EmptyState title="No policies assigned" message="HR will add relevant company policies to your onboarding template." />}
      </div>
    )
  }

  function renderEmployeeAssets() {
    return employeeAssets.length ? <div className="grid gap-3 sm:grid-cols-2">{employeeAssets.map((asset) => <article key={asset._id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div className="flex items-start justify-between gap-2"><div><h3 className="text-sm font-bold">{asset.assetName}</h3><p className="mt-1 text-xs text-slate-500">{asset.category} · ID {asset.assetId}</p><p className="mt-1 text-xs text-slate-400">{asset.brand} {asset.model} · {asset.condition}</p></div><StatusBadge status={asset.status} darkMode={darkMode} /></div>{asset.status === "Allocated" && <button type="button" onClick={() => acknowledgeAsset(asset)} className="mt-3 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white">Confirm receipt</button>}</article>)}</div> : <EmptyState title="No assets allocated" message="Equipment will appear here when the authorized team allocates it." />
  }

  function renderEmployeeTraining() {
    const training = details?.requirements?.training || []
    const courseMap = new Map(employeeEnrollments.map((item) => [String(item.course?._id || item.course), item]))
    return training.length ? <div className="space-y-3">{training.map((item) => {
      const enrollment = courseMap.get(String(item.course)) || {}
      const course = enrollment.course || {}
      return <article key={String(item.course)} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-sm font-bold">{course.title || "Assigned onboarding course"}</h3><p className="mt-1 text-xs text-slate-500">{item.mandatory ? "Mandatory" : "Recommended"} · Due {dateLabel(item.dueDate)}</p></div><StatusBadge status={item.status} darkMode={darkMode} /></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full bg-blue-600" style={{ width: `${item.progressPercentage || 0}%` }} /></div><p className="mt-1 text-right text-xs text-slate-400">{item.progressPercentage || 0}% complete</p><button type="button" onClick={() => setActiveMenu?.("Learning")} className="mt-2 text-xs font-semibold text-blue-600">Open Learning Management</button></article>
    })}</div> : <EmptyState title="No onboarding training assigned" message="Training assignments from your active onboarding template will appear here." />
  }

  function renderEmployeeFinal() {
    const pending = [
      ...(details?.requirements?.documents || []).filter((item) => item.required && !item.verified).map((item) => `Verify: ${item.category}`),
      ...(details?.requirements?.policies || []).some((item) => item.required && !item.acknowledged) ? ["Acknowledge mandatory policies"] : [],
      ...(details?.requirements?.training || []).filter((item) => item.mandatory && !item.completed).map(() => "Complete mandatory training"),
      ...(details?.requirements?.assets || []).some((item) => item.mandatory && !item.acknowledged) ? ["Acknowledge allocated assets"] : []
    ]
    return onboardingCompleted() ? (
      <div className="rounded-2xl bg-emerald-50 p-6 text-center dark:bg-emerald-950/30"><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check size={23} /></span><h3 className="mt-3 text-lg font-bold text-emerald-900 dark:text-emerald-200">Congratulations, {details?.onboarding?.employee?.name || user.name}!</h3><p className="mt-1 text-sm text-emerald-800 dark:text-emerald-300">Your onboarding is complete. Welcome to VividNex.</p></div>
    ) : (
      <div className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800"><h3 className="text-sm font-bold">Final review</h3><p className="mt-1 text-xs text-slate-500">After submitting, HR verifies the requirements and records final approval. You can resume if HR requests changes.</p></div>
        <div><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Pending actions</h3>{pending.length ? <ul className="mt-2 space-y-2">{pending.map((item) => <li key={item} className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200"><span className="h-2 w-2 rounded-full bg-amber-500" />{item}</li>)}</ul> : <p className="mt-2 text-sm text-emerald-600">All employee-submitted requirements are complete; HR verification and approval remain.</p>}</div>
        {onboardingCompleted() && <p className="text-xs text-slate-400">Your completion certificate and authorized onboarding documents will be available below when issued by HR.</p>}
      </div>
    )
  }

  function renderEmployeeChecklist() {
    const tasks = details?.checklist || []
    return (
      <section className={`rounded-2xl border p-4 sm:p-5 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>
        <div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-bold">My onboarding actions</h2><p className="mt-1 text-xs text-slate-500">Only tasks assigned to you are shown here.</p></div><ClipboardCheck className="text-blue-600" size={18} /></div>
        {tasks.length ? <div className="space-y-2">{tasks.map((task) => <div key={task._id} className="flex flex-col justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold">{task.title}</p><p className="mt-1 text-xs text-slate-500">{task.category} · Due {dateLabel(task.dueDate)}{task.description ? ` · ${task.description}` : ""}</p></div><div className="flex items-center gap-2"><StatusBadge status={task.status} darkMode={darkMode} /><select aria-label={`Update ${task.title}`} disabled={!details?.onboarding?.active} className={`${inputClass} w-auto`} value={task.status} onChange={(event) => updateChecklist(task, event.target.value)}>{["Pending", "In Progress", "Completed", "Blocked"].map((item) => <option key={item}>{item}</option>)}</select></div></div>)}</div> : <p className="text-sm text-slate-500">No individual checklist actions are assigned to you.</p>}
        {details?.onboarding?.initialGoals?.length > 0 && <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-700"><h3 className="mb-2 text-sm font-bold">First-week objectives</h3><div className="space-y-2">{details.onboarding.initialGoals.map((goal) => <div key={goal._id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><div><p className="text-sm font-semibold">{goal.title}</p><p className="text-xs text-slate-500">Due {dateLabel(goal.dueDate)}</p></div><select className={`${inputClass} w-auto`} value={goal.status} onChange={(event) => updateGoal(goal, event.target.value)}>{(employeeView ? ["Pending", "In Progress"] : ["Pending", "In Progress", "Completed"]).map((item) => <option key={item}>{item}</option>)}</select></div>)}</div></div>}
      </section>
    )
  }

  async function saveAssignments(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget).entries())
    try {
      setBusy(true)
      await api.patch(`/onboarding/${selectedId}/assignments`, values)
      toast.success("Onboarding contacts updated")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to update onboarding contacts")
    } finally {
      setBusy(false)
    }
  }

  async function publishPolicyVersion(event) {
    event.preventDefault()
    try {
      setBusy(true)
      const data = new FormData(event.currentTarget)
      await api.post(`/onboarding/policies/${policyVersionTarget._id}/versions`, data)
      toast.success("New policy version published")
      setPolicyVersionTarget(null)
      setModal("")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to publish policy version")
    } finally {
      setBusy(false)
    }
  }

  async function submitManagerFeedback(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    try {
      setBusy(true)
      await api.post(`/onboarding/${selectedId}/manager-feedback`, { feedback: data.get("feedback") })
      toast.success("Manager feedback saved")
      setModal("")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to save manager feedback")
    } finally {
      setBusy(false)
    }
  }

  async function changeMeeting(meeting, changes) {
    try {
      const note = changes.status === "Cancelled"
        ? window.prompt("Provide a reason for cancelling this meeting:")
        : ""
      if (changes.status === "Cancelled" && (!note || note.trim().length < 8)) return
      await api.patch(`/onboarding/meetings/${meeting._id}`, { ...changes, note })
      toast.success(changes.status === "Cancelled" ? "Meeting cancelled" : "Meeting updated")
      setRefresh((value) => value + 1)
    } catch (error) {
      showError(error, "Unable to update meeting")
    }
  }

  function renderSelectedSummary() {
    const onboarding = details?.onboarding
    if (!onboarding) return <EmptyState title="Select a new joiner" message="Open an onboarding record from the New Joiners tab to manage its workflow." action="View new joiners" onAction={() => setActiveTab("New Joiners")} />
    const probationReview = probation.find((review) => String(review.onboarding?._id || review.onboarding) === String(onboarding._id))
    return (
      <section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-blue-600">{onboarding.onboardingNumber}</p><h2 className="mt-1 text-lg font-bold">{onboarding.employee?.name || "Employee"} <span className="text-sm font-medium text-slate-500">· {onboarding.employee?.employeeId}</span></h2><p className="mt-1 text-xs text-slate-500">{onboarding.designation} · {onboarding.department} · Joining {dateLabel(onboarding.joiningDate)}</p></div>
          <div className="flex items-center gap-2"><StatusBadge status={onboarding.status} darkMode={darkMode} /><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">{details.progressPercentage ?? onboarding.progressPercentage ?? 0}% complete</span></div>
        </div>
        {!isManager && <div className="mt-4 flex flex-wrap gap-2">{officialDocumentTypes.map((type) => {
          const unavailable = onboarding.status === "Cancelled" ||
            (type === "Onboarding Completion Report" && onboarding.status !== "Completed") ||
            (type === "Probation Confirmation Letter" && probationReview?.status !== "Confirmed")
          return <button key={type} type="button" disabled={busy || unavailable} onClick={() => createOfficialDocument(type)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-blue-700 disabled:opacity-40 dark:border-slate-700 dark:text-blue-300"><FileText size={14} />{type}</button>
        })}</div>}
      </section>
    )
  }

  function renderChecklistManagement() {
    const onboarding = details?.onboarding
    const tasks = details?.checklist || []
    const activity = details?.timeline || details?.activity || []
    return (
      <div className="space-y-4">
        {renderSelectedSummary()}
        {!isManager && generatedDocuments.length > 0 && <section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><h2 className="text-sm font-bold">Issued official documents</h2><div className="mt-3 flex flex-wrap gap-2">{generatedDocuments.map((document) => <button key={document._id} type="button" onClick={() => previewLetter(document)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-blue-700 dark:border-slate-700 dark:text-blue-300">{document.type} · {document.documentNumber}</button>)}</div></section>}
        {onboarding && <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
          <section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>
            <div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-bold">Onboarding checklist</h2><p className="mt-1 text-xs text-slate-500">Role-scoped tasks, due dates, and completion history.</p></div>{(!isManager || String(onboarding.reportingManager?._id) === String(user?._id)) && <button type="button" onClick={() => setModal("add-goal")} className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 dark:border-blue-800 dark:text-blue-300">Add first-week goal</button>}</div>
            {tasks.length ? <div className="space-y-2">{tasks.map((task) => {
              const assigned = task.assignedTo?.name || task.assignedRole || "Unassigned"
              return <article key={task._id} className="rounded-xl border border-slate-100 p-3 dark:border-slate-700"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><p className="text-sm font-semibold">{task.title}</p><p className="mt-1 text-xs text-slate-500">{task.category} · Assigned to {assigned} · Due {dateLabel(task.dueDate)} · {task.priority}</p>{task.description && <p className="mt-1 text-xs text-slate-400">{task.description}</p>}{task.completionReason && <p className="mt-1 text-xs text-slate-500">Resolution: {task.completionReason}</p>}</div>                            <div className="flex items-center gap-2"><StatusBadge status={task.status} darkMode={darkMode} /><select aria-label={`Update ${task.title}`} className={`${inputClass} w-auto`} value={task.status} onChange={(event) => updateChecklist(task, event.target.value)}>{["Pending", "In Progress", "Completed", "Blocked", "Not Applicable"].map((item) => <option key={item}>{item}</option>)}</select>{task.linkedTask && <span className="text-[10px] text-emerald-600">Linked to Tasks</span>}{!task.linkedTask && ["Manager", "Employee"].includes(task.assignedRole) && <button type="button" onClick={() => linkTask(task)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] font-semibold dark:border-slate-700">Link task</button>}</div></div>{task.comments && <p className="mt-2 text-xs text-slate-500">Comment: {task.comments}</p>}</article>
            })}</div> : <EmptyState title="No checklist items" message="The selected template has no checklist tasks." />}
            {onboarding.initialGoals?.length > 0 && <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-700"><h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">First-week goals</h3>{onboarding.initialGoals.map((goal) => <div key={goal._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800"><div><p className="font-semibold">{goal.title}</p><p className="mt-1 text-slate-500">Due {dateLabel(goal.dueDate)} · {goal.description}</p></div><StatusBadge status={goal.status} darkMode={darkMode} /></div>)}</div>}
          </section>
          <div className="space-y-4">
            {!isManager && <section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><h2 className="text-sm font-bold">Onboarding contacts</h2><form onSubmit={saveAssignments} className="mt-3 space-y-3">
              {[["reportingManager", "Reporting manager", options.managers, onboarding.reportingManager?._id], ["departmentHead", "Department head", options.managers, onboarding.departmentHead?._id], ["mentor", "Mentor", options.employees, onboarding.mentor?._id], ["onboardingCoordinator", "Onboarding coordinator", options.hrUsers, onboarding.onboardingCoordinator?._id], ["hrRepresentative", "HR representative", options.hrUsers, onboarding.hrRepresentative?._id]].map(([name, label, people, value]) => <label key={name} className="block space-y-1"><span className="text-xs font-semibold text-slate-500">{label}</span><select key={`${selectedId}-${name}`} name={name} defaultValue={value || ""} className={inputClass}><option value="">Not assigned</option>{people.map((person) => <option key={person._id} value={person._id}>{person.name} · {person.employeeId || person.role}</option>)}</select></label>)}
              <button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Save assignments"}</button>
            </form></section>}
            <section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><div className="flex items-center justify-between"><h2 className="text-sm font-bold">Manager feedback</h2>{(!isManager || String(onboarding.reportingManager?._id) === String(user?._id)) && <button type="button" onClick={() => setModal("manager-feedback")} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700">Add feedback</button>}</div>{onboarding.managerFeedback?.length ? <div className="mt-3 space-y-2">{onboarding.managerFeedback.map((item) => <article key={item._id} className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800"><p className="font-semibold">{item.manager?.name || "Manager"} · {dateLabel(item.createdAt)}</p><p className="mt-1 whitespace-pre-wrap text-slate-600 dark:text-slate-300">{item.feedback}</p></article>)}</div> : <p className="mt-2 text-xs text-slate-500">No feedback submitted.</p>}</section>
            <section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><h2 className="text-sm font-bold">Workflow actions</h2><div className="mt-3 flex flex-wrap gap-2">{onboarding.status === "Submitted" && <><button type="button" onClick={() => updateOnboardingStatus("Under Verification")} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">Start verification</button><button type="button" onClick={() => { setRequestedStatus("Changes Requested"); setModal("status-note") }} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-700">Request changes</button></>}{onboarding.status === "Under Verification" && <><button type="button" onClick={() => updateOnboardingStatus("Pending Final Approval")} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">Send for final approval</button><button type="button" onClick={() => { setRequestedStatus("Changes Requested"); setModal("status-note") }} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-700">Request changes</button></>}{onboarding.status === "Changes Requested" && <button type="button" onClick={() => updateOnboardingStatus("Under Verification")} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">Resume verification</button>}{onboarding.status === "Pending Final Approval" && <button type="button" onClick={() => updateOnboardingStatus("Completed", true)} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">Confirm and complete</button>}{onboarding.active && <button type="button" onClick={() => { setRequestedStatus("Cancelled"); setModal("status-note") }} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Cancel onboarding</button>}</div><p className="mt-2 text-[10px] text-slate-400">Final completion is validated by the server against mandatory documents, policies, assets, and training.</p></section>
          </div>
        </div>}
        <section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold">Introduction meetings</h2>{!isManager || onboarding?.reportingManager?._id === user?._id ? <button type="button" onClick={() => { setMeetingForm((current) => ({ ...current, onboardingId: selectedId })); setModal("schedule-meeting") }} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">Schedule meeting</button> : null}</div>{meetings.filter((meeting) => String(meeting.onboarding?._id || meeting.onboarding) === selectedId).length ? <div className="grid gap-2 md:grid-cols-2">{meetings.filter((meeting) => String(meeting.onboarding?._id || meeting.onboarding) === selectedId).map((meeting) => <article key={meeting._id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><div className="flex justify-between gap-2"><p className="text-sm font-semibold">{meeting.topic}</p><StatusBadge status={meeting.status} darkMode={darkMode} /></div><p className="mt-1 text-xs text-slate-500">{dateLabel(meeting.startsAt)} · {new Date(meeting.startsAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })} IST · {meeting.durationMinutes} min</p><p className="mt-1 text-xs text-slate-500">{meeting.manager?.name} · {meeting.location || (meeting.meetingLink ? "Online" : "Location not set")}</p>{meeting.meetingLink && <a className="mt-2 inline-block text-xs font-semibold text-blue-600" href={meeting.meetingLink} target="_blank" rel="noreferrer">Open meeting link</a>}{meeting.status === "Scheduled" && <div className="mt-3 flex gap-2"><button type="button" onClick={() => changeMeeting(meeting, { status: "Completed" })} className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700">Mark complete</button><button type="button" onClick={() => changeMeeting(meeting, { status: "Cancelled" })} className="rounded-lg border border-rose-200 px-2 py-1 text-xs text-rose-700">Cancel</button></div>}</article>)}</div> : <p className="text-xs text-slate-500">No introduction meetings for this new joiner.</p>}</section>
        {!isManager && <section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><h2 className="text-sm font-bold">Activity timeline</h2>{activity.length ? <ol className="mt-3 space-y-3">{activity.slice(-8).reverse().map((entry, index) => <li key={entry._id || index} className="border-l-2 border-blue-200 pl-3"><p className="text-xs font-semibold">{entry.type || entry.action || entry.event}</p><p className="mt-1 text-[10px] text-slate-500">{dateLabel(entry.createdAt)} {entry.status ? `· ${entry.status}` : ""} {entry.remarks ? `· ${entry.remarks}` : entry.note ? `· ${entry.note}` : ""}</p></li>)}</ol> : <p className="mt-2 text-xs text-slate-500">No recorded activity yet.</p>}</section>}
      </div>
    )
  }

  function renderDocumentsTab() {
    const onboarding = details?.onboarding
    return <div className="space-y-4">{renderSelectedSummary()}{onboarding && <section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-bold">Private employee documents</h2><p className="mt-1 text-xs text-slate-500">Uploads are stored outside the public web root. Verification is version-specific.</p></div><StatusBadge status={selectedBankDetails?.status || "Bank details not submitted"} darkMode={darkMode} /></div>{renderDocumentPanel(false)}</section>}{onboarding && <section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-bold">Bank details · {selectedBankDetails?.maskedAccountNumber || "Not submitted"}</h2><p className="mt-1 text-xs text-slate-500">{selectedBankDetails ? `${selectedBankDetails.bankName} · ${selectedBankDetails.accountType} · IFSC ${selectedBankDetails.ifscCode}` : "Encrypted bank data is not visible to managers."}</p>{selectedBankDetails?.verificationRemarks && <p className="mt-1 text-xs text-amber-700">{selectedBankDetails.verificationRemarks}</p>}</div>{selectedBankDetails && <div className="flex flex-wrap gap-2"><button type="button" onClick={() => verifyBank("Verified")} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">Verify</button><button type="button" onClick={() => verifyBank("Resubmission Required")} className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-700">Request resubmission</button><button type="button" onClick={() => verifyBank("Rejected")} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Reject</button></div>}</div></section>}</div>
  }

  function renderAssetsTab() {
    return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Asset inventory and onboarding allocation</h2><p className="mt-1 text-xs text-slate-500">Existing records remain available; only HR/Admin can allocate assets.</p></div><button type="button" onClick={() => setModal("create-asset")} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={15} />Allocate asset</button></div>{assets.length ? <div className={`overflow-x-auto rounded-2xl border ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50 text-slate-500 dark:bg-slate-800"><tr>{["Asset", "Employee", "Onboarding", "Condition", "Status", "Actions"].map((item) => <th key={item} className="px-4 py-3 font-bold uppercase">{item}</th>)}</tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{assets.map((asset) => <tr key={asset._id}><td className="px-4 py-3"><p className="font-semibold">{asset.assetName}</p><p className="text-slate-400">{asset.assetId} · {asset.category}</p></td><td className="px-4 py-3">{asset.employee?.name || "Unassigned"}</td><td className="px-4 py-3">{asset.onboarding?.onboardingNumber || "—"}</td><td className="px-4 py-3">{asset.condition}</td><td className="px-4 py-3"><StatusBadge status={asset.status} darkMode={darkMode} /></td><td className="px-4 py-3"><div className="flex gap-2">{asset.status === "Requested" && <button type="button" onClick={() => updateAsset(asset, "Approved")} className="rounded border border-blue-200 px-2 py-1 text-blue-700">Approve</button>}{asset.status === "Approved" && <button type="button" onClick={() => updateAsset(asset, "Allocated")} className="rounded bg-blue-600 px-2 py-1 text-white">Allocate</button>}{asset.status === "Acknowledged" && <button type="button" onClick={() => updateAsset(asset, "Returned")} className="rounded border border-rose-200 px-2 py-1 text-rose-700">Return</button>}</div></td></tr>)}</tbody></table></div> : <EmptyState title="No onboarding assets" message="Create an asset allocation after selecting an active onboarding record." />}</div>
  }

  function renderTrainingTab() {
    const training = details?.requirements?.training || []
    return <div className="space-y-4">{renderSelectedSummary()}<section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><h2 className="text-sm font-bold">Assigned LMS training</h2><p className="mt-1 text-xs text-slate-500">Enrollment and completion status are sourced from Learning Management System records.</p>{training.length ? <div className="mt-3 space-y-2">{training.map((item) => <div key={String(item.course?._id || item.course)} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800"><div><p className="text-sm font-semibold">{item.title || item.course?.title || "Assigned course"}</p><p className="text-xs text-slate-500">{item.mandatory ? "Mandatory" : "Optional"} · Due {dateLabel(item.dueDate)}</p></div><StatusBadge status={item.status || "Not Started"} darkMode={darkMode} /></div>)}</div> : <EmptyState title="No assigned training" message="The selected onboarding template may not include published courses." />}</section></div>
  }

  function renderProbationTab() {
    return <div className="space-y-4"><div><h2 className="text-lg font-bold">Probation reviews</h2><p className="mt-1 text-xs text-slate-500">Review dates are generated from each onboarding template and joining date.</p></div>{probation.length ? <div className="grid gap-3 xl:grid-cols-2">{probation.map((review) => <article key={review._id} className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><div className="flex items-start justify-between gap-2"><div><h3 className="text-sm font-bold">{review.employee?.name || "Employee"} · {review.employee?.employeeId}</h3><p className="mt-1 text-xs text-slate-500">{review.employee?.department} · Joined {dateLabel(review.joiningDate)} · Review due {dateLabel(review.reviewDate)}</p></div><StatusBadge status={review.status} darkMode={darkMode} /></div><p className="mt-2 text-xs text-slate-500">Expected probation completion: {dateLabel(review.expectedCompletionDate)} · Reporting manager: {review.reportingManager?.name || "Unassigned"}</p>{review.managerComments && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800">Manager feedback: {review.managerComments}</p>}{review.employeeFeedback && <p className="mt-2 whitespace-pre-wrap rounded-xl bg-blue-50 p-3 text-xs dark:bg-blue-950/30">Employee feedback: {review.employeeFeedback}</p>}<div className="mt-3 flex flex-wrap gap-2">{(isManager && String(review.reportingManager?._id || review.reportingManager) === String(user?._id)) && <button type="button" onClick={() => { setProbationFeedbackId(review._id); setModal("probation-feedback") }} className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 dark:border-blue-800 dark:text-blue-300">Submit manager review</button>}{!isManager && !["Confirmed", "Extended"].includes(review.status) && <button type="button" onClick={() => { setProbationDecisionId(review._id); setModal("probation-decision") }} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">Record HR decision</button>}</div></article>)}</div> : <EmptyState title="No probation reviews" message="Reviews will be created after onboarding completion." />}</div>
  }

  function renderPoliciesTab() {
    return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Company policies</h2><p className="mt-1 text-xs text-slate-500">Publish versioned policy content; prior employee acknowledgements remain immutable.</p></div><button type="button" onClick={() => setModal("create-policy")} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={15} />Create policy</button></div><div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(300px,0.7fr)]"><div className="space-y-3">{policies.length ? policies.map((policy) => <article key={policy._id} className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-sm font-bold">{policy.title}</h3><p className="mt-1 text-xs text-slate-500">Version {policy.currentVersion} · {policy.mandatoryForOnboarding ? "Required for onboarding" : "Optional"} · {policy.active ? "Active" : "Inactive"}</p></div><button type="button" onClick={() => { setPolicyVersionTarget(policy); setModal("policy-version") }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700">Publish version</button></div><p className="mt-2 text-xs text-slate-500">{policy.description}</p></article>) : <EmptyState title="No company policies" message="Create a policy before assigning it through an onboarding template." />}</div><section className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><h3 className="text-sm font-bold">Recent acknowledgements</h3>{policyAcknowledgements.length ? <div className="mt-3 max-h-[34rem] space-y-2 overflow-y-auto">{policyAcknowledgements.map((item) => <div key={item._id} className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800"><p className="font-semibold">{item.employee?.name || "Employee"} · {item.policy?.title || "Policy"}</p><p className="mt-1 text-slate-500">Version {item.version} · {dateLabel(item.acknowledgedAt)}</p></div>)}</div> : <p className="mt-2 text-xs text-slate-500">No policy acknowledgements recorded.</p>}</section></div></div>
  }

  function renderReportsTab() {
    return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Onboarding reports</h2><p className="mt-1 text-xs text-slate-500">Export current authorized records as CSV. Sensitive bank and document details are excluded from manager views.</p></div><button type="button" onClick={exportReport} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Download size={15} />Export CSV</button></div><div className={`overflow-x-auto rounded-2xl border ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>{reports.length ? <table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50 text-slate-500 dark:bg-slate-800"><tr>{["Employee", "Department", "Joining date", "Status", "Progress", ...(!isManager ? ["Pending documents"] : []), "Pending courses"].map((item) => <th key={item} className="px-4 py-3 font-bold">{item}</th>)}</tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">{reports.map((row) => <tr key={row._id}><td className="px-4 py-3"><p className="font-semibold">{row.employee}</p><p className="text-slate-400">{row.employeeId}</p></td><td className="px-4 py-3">{row.department}</td><td className="px-4 py-3">{dateLabel(row.joiningDate)}</td><td className="px-4 py-3"><StatusBadge status={row.status} darkMode={darkMode} /></td><td className="px-4 py-3">{row.progressPercentage}%</td>{!isManager && <td className="px-4 py-3">{row.pendingDocuments}</td>}<td className="px-4 py-3">{row.pendingTraining}</td></tr>)}</tbody></table> : <EmptyState title="No report data" message="Onboarding reports will appear when employee onboarding records exist." />}</div></div>
  }

  function renderTemplatesTab() {
    return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Onboarding templates</h2><p className="mt-1 text-xs text-slate-500">Reusable, versioned onboarding requirements by department or role.</p></div><button type="button" onClick={() => { setEditingTemplate(null); setModal("template-editor") }} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={15} />Create template</button></div>{templates.length ? <div className="grid gap-3 lg:grid-cols-2">{templates.map((template) => <article key={template._id} className={`rounded-2xl border p-4 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}><div className="flex items-start justify-between gap-2"><div><h3 className="text-sm font-bold">{template.name}</h3><p className="mt-1 text-xs text-slate-500">{template.department || "All departments"} · {template.designation || "All designations"} · {template.probationDurationDays} probation days</p></div><StatusBadge status={template.active ? "Active" : "Inactive"} darkMode={darkMode} /></div><p className="mt-2 text-xs text-slate-500">{template.description || "No description"}</p><div className="mt-3 flex flex-wrap gap-2 text-[10px] text-slate-500"><span>{template.requiredDocuments?.length || 0} document types</span><span>{template.checklistTasks?.length || 0} checklist tasks</span><span>{template.policies?.length || 0} policies</span><span>{template.trainingCourses?.length || 0} LMS courses</span></div><div className="mt-4 flex gap-2"><button type="button" onClick={() => { setEditingTemplate(template); setModal("template-editor") }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700">Edit</button><button type="button" onClick={() => changeTemplateStatus(template)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${template.active ? "border border-amber-200 text-amber-700" : "bg-blue-600 text-white"}`}>{template.active ? "Deactivate" : "Activate"}</button></div></article>)}</div> : <EmptyState title="No onboarding templates" message="Create a template before starting onboarding for a new employee." />}</div>
  }

  function renderStaffWorkspace() {
    let panel
    if (activeTab === "Overview") panel = renderOverview()
    else if (activeTab === "New Joiners") panel = renderJoiners()
    else if (activeTab === "Checklists") panel = renderChecklistManagement()
    else if (activeTab === "Documents") panel = renderDocumentsTab()
    else if (activeTab === "Asset Allocation") panel = renderAssetsTab()
    else if (activeTab === "Training") panel = renderTrainingTab()
    else if (activeTab === "Probation") panel = renderProbationTab()
    else if (activeTab === "Policies") panel = renderPoliciesTab()
    else if (activeTab === "Templates") panel = renderTemplatesTab()
    else panel = renderReportsTab()

    return (
      <main className="mx-auto max-w-[1500px] space-y-5 px-3 py-4 sm:px-6 sm:py-6">
        <header className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-[#111f35] sm:flex-row sm:items-center sm:px-6">
          <div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-600">VividNex People Operations</p><h1 className={`mt-1 text-xl font-bold ${darkClass}`}>Employee Onboarding</h1><p className="mt-1 text-xs text-slate-500">Coordinate secure employee setup, approvals, and first-week readiness.</p></div>
          <div className="flex items-center gap-2"><button type="button" aria-label="Refresh onboarding data" onClick={() => setRefresh((value) => value + 1)} className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"><RefreshCw size={16} /></button>{!isManager && <button type="button" onClick={openCreateOnboarding} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} />Start onboarding</button>}</div>
        </header>
        <nav aria-label="Onboarding sections" className={`flex gap-1 overflow-x-auto rounded-2xl border p-1.5 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>
          {tabs.map(([label, Icon]) => <button key={label} type="button" onClick={() => setActiveTab(label)} aria-current={activeTab === label ? "page" : undefined} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${activeTab === label ? "bg-blue-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}><Icon size={15} />{label}</button>)}
        </nav>
        {loading && activeTab !== "Overview" && <div role="status" className="h-1 animate-pulse rounded-full bg-blue-200" />}
        {panel}

        {modal === "create-onboarding" && <Modal title="Start employee onboarding" onClose={() => setModal("")}><form onSubmit={createOnboarding} className="space-y-4"><label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-500">Existing employee *</span><select name="employeeId" required className={inputClass}><option value="">Select an employee</option>{options.employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId} · {employee.department || "Unassigned"}</option>)}</select></label><label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-500">Active onboarding template *</span><select name="templateId" required className={inputClass}><option value="">Select a template</option>{options.templates.map((template) => <option key={template._id} value={template._id}>{template.name}{template.department ? ` · ${template.department}` : ""}</option>)}</select></label><label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-500">Reporting manager (optional)</span><select name="reportingManager" className={inputClass}><option value="">Assign later</option>{options.managers.map((person) => <option key={person._id} value={person._id}>{person.name} · {person.employeeId}</option>)}</select></label><p className="text-xs text-slate-500">This links onboarding to an existing employee account; it will not create another account, password, or employee ID.</p><div className="flex justify-end gap-2"><button type="button" onClick={() => setModal("")} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700">Cancel</button><button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Starting..." : "Start onboarding"}</button></div></form></Modal>}

        {modal === "template-editor" && <Modal title={editingTemplate ? "Edit onboarding template" : "Create onboarding template"} wide onClose={() => { setModal(""); setEditingTemplate(null) }}><OnboardingTemplateEditor template={editingTemplate} options={options} policies={policies} courses={courses} busy={busy} onClose={() => { setModal(""); setEditingTemplate(null) }} onSave={saveTemplate} /></Modal>}

        {modal === "create-policy" && <Modal title="Create company policy" onClose={() => setModal("")}><form onSubmit={createPolicy} className="space-y-3"><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Policy title *</span><input name="title" required maxLength={160} className={inputClass} value={policyForm.title} onChange={(event) => setPolicyForm({ ...policyForm, title: event.target.value })} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Description</span><textarea name="description" rows={2} maxLength={2000} className={inputClass} value={policyForm.description} onChange={(event) => setPolicyForm({ ...policyForm, description: event.target.value })} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Policy content</span><textarea name="content" rows={7} maxLength={40000} className={inputClass} value={policyForm.content} onChange={(event) => setPolicyForm({ ...policyForm, content: event.target.value })} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Effective date *</span><input name="effectiveDate" required type="date" className={inputClass} value={policyForm.effectiveDate} onChange={(event) => setPolicyForm({ ...policyForm, effectiveDate: event.target.value })} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Optional PDF attachment</span><input name="file" type="file" accept=".pdf,application/pdf" className={inputClass} /></label><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={policyForm.mandatoryForOnboarding} onChange={(event) => setPolicyForm({ ...policyForm, mandatoryForOnboarding: event.target.checked })} />Mandatory for onboarding by default</label><p className="text-xs text-slate-500">Provide policy text or a PDF attachment; policy files remain private.</p><div className="flex justify-end"><button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Create policy"}</button></div></form></Modal>}

        {modal === "policy-version" && policyVersionTarget && <Modal title={`Publish version ${policyVersionTarget.currentVersion + 1}`} onClose={() => { setModal(""); setPolicyVersionTarget(null) }}><form onSubmit={publishPolicyVersion} className="space-y-3"><p className="text-sm font-semibold">{policyVersionTarget.title}</p><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Release notes</span><input name="releaseNote" maxLength={500} className={inputClass} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Updated policy content</span><textarea name="content" rows={7} maxLength={40000} className={inputClass} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Effective date *</span><input name="effectiveDate" type="date" required className={inputClass} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Optional PDF attachment</span><input name="file" type="file" accept=".pdf,application/pdf" className={inputClass} /></label><p className="text-xs text-slate-500">Publish requires new policy content or a PDF. Existing acknowledgements remain tied to their original versions.</p><button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Publishing..." : "Publish new version"}</button></form></Modal>}

        {modal === "create-asset" && <Modal title="Allocate onboarding asset" onClose={() => setModal("")}><form onSubmit={createAsset} className="space-y-3"><div className="grid gap-3 sm:grid-cols-2"><label className="space-y-1"><span className="text-xs font-semibold text-slate-500">Asset ID *</span><input required className={inputClass} value={assetForm.assetId} onChange={(event) => setAssetForm({ ...assetForm, assetId: event.target.value })} /></label><label className="space-y-1"><span className="text-xs font-semibold text-slate-500">Asset name *</span><input required className={inputClass} value={assetForm.assetName} onChange={(event) => setAssetForm({ ...assetForm, assetName: event.target.value })} /></label><label className="space-y-1"><span className="text-xs font-semibold text-slate-500">Category *</span><select className={inputClass} value={assetForm.category} onChange={(event) => setAssetForm({ ...assetForm, category: event.target.value })}>{["Laptop", "Desktop", "Mobile Phone", "Monitor", "Keyboard", "Mouse", "Headphones", "Employee ID Card", "Access Card", "Other Equipment"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="space-y-1"><span className="text-xs font-semibold text-slate-500">Condition</span><select className={inputClass} value={assetForm.condition} onChange={(event) => setAssetForm({ ...assetForm, condition: event.target.value })}>{["New", "Good", "Fair", "Needs Repair"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="space-y-1 sm:col-span-2"><span className="text-xs font-semibold text-slate-500">Active employee onboarding *</span><select required className={inputClass} value={assetForm.onboardingId} onChange={(event) => { const selected = records.find((item) => String(item._id) === event.target.value); setAssetForm({ ...assetForm, onboardingId: event.target.value, employeeId: selected?.employee?._id || selected?.employee || "" }) }}><option value="">Select a new joiner</option>{records.filter((item) => item.active).map((item) => <option key={item._id} value={item._id}>{item.employee?.name} · {item.employee?.employeeId} · {item.onboardingNumber}</option>)}</select></label><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={assetForm.requiredAcknowledgement} onChange={(event) => setAssetForm({ ...assetForm, requiredAcknowledgement: event.target.checked })} />Require employee acknowledgement</label><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={assetForm.mandatory} onChange={(event) => setAssetForm({ ...assetForm, mandatory: event.target.checked })} />Mandatory onboarding item</label></div><div className="flex justify-end gap-2"><button type="button" onClick={() => setModal("")} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700">Cancel</button><button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Create allocation"}</button></div></form></Modal>}

        {modal === "schedule-meeting" && <Modal title="Schedule introduction meeting" onClose={() => setModal("")}><form onSubmit={scheduleMeeting} className="space-y-3"><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">New joiner *</span><select required className={inputClass} value={meetingForm.onboardingId} onChange={(event) => setMeetingForm({ ...meetingForm, onboardingId: event.target.value })}><option value="">Select new joiner</option>{records.filter((item) => item.active).map((item) => <option key={item._id} value={item._id}>{item.employee?.name} · {item.onboardingNumber}</option>)}</select></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Meeting topic *</span><input required maxLength={160} className={inputClass} value={meetingForm.topic} onChange={(event) => setMeetingForm({ ...meetingForm, topic: event.target.value })} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Date and time (Asia/Kolkata) *</span><input required type="datetime-local" className={inputClass} value={meetingForm.startsAt} onChange={(event) => setMeetingForm({ ...meetingForm, startsAt: event.target.value })} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Duration (minutes)</span><input required type="number" min="15" max="180" step="15" className={inputClass} value={meetingForm.durationMinutes} onChange={(event) => setMeetingForm({ ...meetingForm, durationMinutes: Number(event.target.value) })} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Location</span><input maxLength={180} className={inputClass} value={meetingForm.location} onChange={(event) => setMeetingForm({ ...meetingForm, location: event.target.value })} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Secure meeting link (HTTPS)</span><input type="url" className={inputClass} value={meetingForm.meetingLink} onChange={(event) => setMeetingForm({ ...meetingForm, meetingLink: event.target.value })} /></label><p className="text-xs text-slate-500">Scheduling checks for manager/employee conflicts before saving.</p><button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Scheduling..." : "Schedule meeting"}</button></form></Modal>}

        {modal === "add-goal" && <Modal title="Add first-week goal" onClose={() => setModal("")}><form onSubmit={saveGoal} className="space-y-3"><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Goal title *</span><input name="title" required maxLength={160} className={inputClass} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Description</span><textarea name="description" maxLength={1000} rows={3} className={inputClass} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Due date *</span><input name="dueDate" type="date" required className={inputClass} /></label><button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Assign goal"}</button></form></Modal>}

        {modal === "manager-feedback" && <Modal title="Submit manager feedback" onClose={() => setModal("")}><form onSubmit={submitManagerFeedback} className="space-y-3"><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Confidential onboarding feedback *</span><textarea name="feedback" required minLength={10} maxLength={3000} rows={6} className={inputClass} placeholder="Share onboarding support, role clarity, and first-week observations." /></label><p className="text-xs text-slate-500">This feedback is visible to authorized HR/Admin and the assigned manager only.</p><button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Submitting..." : "Save feedback"}</button></form></Modal>}

        {modal === "status-note" && <Modal title={requestedStatus === "Cancelled" ? "Cancel onboarding" : "Request profile changes"} onClose={() => setModal("")}><form onSubmit={(event) => { event.preventDefault(); updateOnboardingStatus(requestedStatus, requestedStatus === "Cancelled", decisionNote) }} className="space-y-3"><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">{requestedStatus === "Cancelled" ? "Reason for cancellation *" : "Changes required *"}</span><textarea required minLength={8} maxLength={500} rows={4} className={inputClass} value={decisionNote} onChange={(event) => setDecisionNote(event.target.value)} /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setModal("")} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700">Keep record</button><button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Confirm</button></div></form></Modal>}

        {modal === "probation-feedback" && <Modal title="Submit probation feedback" onClose={() => setModal("")}><form onSubmit={submitProbationFeedback} className="space-y-3"><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Manager review *</span><textarea name="feedback" required minLength={10} maxLength={5000} rows={6} className={inputClass} /></label><button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Submit review</button></form></Modal>}

        {modal === "probation-decision" && <Modal title="Record HR probation decision" onClose={() => setModal("")}><form onSubmit={makeProbationDecision} className="space-y-3"><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Decision *</span><select name="action" required className={inputClass}><option value="Confirm">Confirm employment</option><option value="Extend">Extend probation</option></select></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Extension days (if extending)</span><input name="extensionDays" type="number" min="0" max="365" defaultValue="0" className={inputClass} /></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Decision note *</span><textarea name="note" required minLength={8} maxLength={500} rows={4} className={inputClass} /></label><p className="text-xs text-slate-500">Confirming this decision records the authorized HR/Admin actor and timestamp.</p><button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Confirm decision</button></form></Modal>}

        {verificationTarget && <Modal title={`Review ${verificationTarget.document.category}`} onClose={() => setVerificationTarget(null)}><form onSubmit={verifyDocument} className="space-y-3"><p className="text-xs text-slate-500">Version {verificationTarget.version} · {verificationTarget.document.versions?.[verificationTarget.version - 1]?.originalName}</p><FileDownloadButton path={`/onboarding/documents/${verificationTarget.document._id}/versions/${verificationTarget.version}/download`} name={verificationTarget.document.versions?.[verificationTarget.version - 1]?.originalName} onError={(message) => toast.error(message)} /><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Review outcome *</span><select name="status" required className={inputClass}><option>Verified</option><option>Rejected</option><option>Resubmission Required</option></select></label><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Review notes</span><textarea name="remarks" maxLength={500} rows={3} className={inputClass} /></label><button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Save document review</button></form></Modal>}

        {letterDocument && <Suspense fallback={null}><OnboardingLetterPreview document={letterDocument} onClose={() => setLetterDocument(null)} /></Suspense>}
      </main>
    )
  }

  function onboardingCompleted() {
    return details?.onboarding?.status === "Completed"
  }

  if (loading && !overview && !details) {
    return <div role="status" className="flex min-h-72 items-center justify-center gap-3 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={18} />Loading onboarding workspace...</div>
  }

  if (employeeView) {
    return (
      <>
        {renderEmployeePortal()}
        {modal === "employee-probation-feedback" && <Modal title="Submit probation feedback" onClose={() => setModal("")}><form onSubmit={submitProbationFeedback} className="space-y-3"><label className="block space-y-1"><span className="text-xs font-semibold text-slate-500">Feedback for your probation review *</span><textarea name="feedback" required minLength={10} maxLength={3000} rows={6} className={inputClass} /></label><button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Submit feedback</button></form></Modal>}
      </>
    )
  }

  return renderStaffWorkspace()
}

export default Onboarding

