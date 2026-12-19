import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Archive,
  BadgeCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Grid2X2,
  HardDrive,
  History,
  List,
  LoaderCircle,
  Search,
  Share2,
  ShieldCheck,
  Star,
  Upload,
  X
} from "lucide-react"
import toast from "react-hot-toast"
import {
  addDocumentVersion,
  archiveDocument,
  changeHold,
  saveDocumentRequirement,
  getDocumentContent,
  getDocumentFolders,
  getDocumentHistory,
  getDocumentOptions,
  getDocumentOverview,
  getDocumentRequirementCompliance,
  getDocumentRequirements,
  getMyDocumentRequirements,
  getRetentionPolicies,
  listDocuments,
  saveRetentionPolicy,
  toggleDocumentStar,
  uploadDocuments,
  verifyDocument
} from "../services/documentService"

const categories = [
  "Personal",
  "Employment",
  "Education",
  "Experience",
  "Salary Slip",
  "Offer Letter",
  "Joining Letter",
  "Relieving Letter",
  "Company Policy",
  "Training Certificate",
  "Contract",
  "Department Document",
  "Other"
]

const sensitiveCategories = new Set(["Salary Slip", "Offer Letter", "Joining Letter", "Relieving Letter", "Contract"])
const views = [
  { value: "", label: "All Documents" },
  { value: "recent", label: "Recently Added" },
  { value: "starred", label: "Starred" },
  { value: "shared", label: "Shared" },
  { value: "expiring", label: "Expiring Soon" },
  { value: "expired", label: "Expired" },
  { value: "pending", label: "Pending Verification" }
]

const panelClass = "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-[#152238]"
const fieldClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-blue-500"

function formatBytes(bytes = 0) {
  if (!bytes) return "0 B"
  const units = ["B", "KB", "MB", "GB"]
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / (1024 ** index)).toFixed(index ? 1 : 0)} ${units[index]}`
}

function formatDate(value) {
  if (!value) return "No expiry"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Invalid date" : date.toLocaleDateString("en-IN")
}

function displayName(value) {
  if (!value) return "Company document"
  return `${value.name || "Employee"}${value.employeeId ? ` · ${value.employeeId}` : ""}`
}

function DocumentStatus({ document }) {
  const expired = document.expiryDate && new Date(document.expiryDate) < new Date()
  const status = expired ? "Expired" : document.verificationStatus
  const styles = status === "Verified"
    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
    : status === "Expired" || status === "Rejected"
      ? "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
      : status === "Pending Verification"
        ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${styles}`}>{status}</span>
}

function DocumentPreview({ preview, onClose }) {
  if (!preview) return null
  const isImage = preview.mimeType?.startsWith("image/")
  const isPdf = preview.mimeType === "application/pdf"
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label="Document preview">
      <section className="flex h-[min(90vh,900px)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-700">
          <div className="min-w-0"><h2 className="truncate font-bold">{preview.title}</h2><p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{preview.fileName}</p></div>
          <button type="button" onClick={onClose} className={buttonClass} aria-label="Close preview"><X size={17} /></button>
        </header>
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-slate-100 p-3 dark:bg-slate-950">
          {isPdf
            ? <iframe title={`Preview: ${preview.title}`} src={preview.url} className="h-full min-h-[60vh] w-full rounded-lg bg-white" />
            : isImage
              ? <img src={preview.url} alt={preview.title} className="max-h-full max-w-full object-contain" />
              : <p className="max-w-md text-center text-sm text-slate-600 dark:text-slate-300">Preview is available for PDF and image files. Download this document to view it.</p>}
        </div>
      </section>
    </div>
  )
}

function DocumentHistory({ history, onClose, download }) {
  if (!history) return null
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label="Document version and access history">
      <section className="max-h-[85vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Version and access history</h2><button type="button" onClick={onClose} className={buttonClass} aria-label="Close history"><X size={17} /></button></div>
        <h3 className="mb-2 mt-5 text-sm font-bold">Versions</h3>
        <div className="space-y-2">{history.versions?.map((version) => <div key={version.version} className="flex flex-wrap justify-between gap-2 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800"><span>v{version.version} · {version.originalName} · {formatBytes(version.size)}</span><span className="text-slate-600 dark:text-slate-300">{formatDate(version.uploadedAt)}</span>
          <button type="button" className={buttonClass} onClick={()=>download(history.document,version.version)}>Download v{version.version}</button></div>)}</div>
        {history.holdHistory?.map(h=><p className="text-sm mt-2" key={h._id}>{h.held?"Hold placed":"Hold released"} · {h.reference} · {h.actor?.name} · {formatDate(h.at)}</p>)}
        {history.verificationHistory?.map(h=><p className="text-sm mt-2" key={h._id}>{h.status} · {h.remarks} · {formatDate(h.reviewedAt)}</p>)}
        <h3 className="mb-2 mt-5 text-sm font-bold">Access history</h3>
        <div className="space-y-2">{history.accessHistory?.length ? history.accessHistory.slice().reverse().map((entry, index) => <div key={`${entry._id || entry.accessedAt}-${index}`} className="flex flex-wrap justify-between gap-2 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800"><span>{entry.action} · {entry.actor?.name || "User"} · v{entry.version}</span><span className="text-slate-600 dark:text-slate-300">{formatDate(entry.accessedAt)}</span></div>) : <p className="text-sm text-slate-600 dark:text-slate-300">No recorded preview or download events.</p>}</div>
      </section>
    </div>
  )
}

function RetentionSettings({ policies, onSaved }) {
  const [category, setCategory] = useState(categories[0])
  const [days, setDays] = useState("")
  const [active, setActive] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const policy = policies.find((item) => item.category === category)
    setDays(policy ? String(policy.retentionDays) : "")
    setActive(policy?.active ?? true)
  }, [category, policies])

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    try {
      await saveRetentionPolicy(category, { retentionDays: Number(days), active })
      toast.success("Retention policy saved")
      onSaved().catch(() => toast.error("Policy was saved, but the library could not refresh"))
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save retention policy")
    } finally {
      setSaving(false)
    }
  }

  return (
    <details className={`${panelClass} p-4`}>
      <summary className="cursor-pointer text-sm font-bold">Document retention policies</summary>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">Policies set a review/retention date for new uploads. Files are not automatically deleted.</p>
      <form onSubmit={save} className="mt-4 grid gap-3 sm:grid-cols-[1.4fr_1fr_auto_auto] sm:items-end">
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Category<select value={category} onChange={(event) => setCategory(event.target.value)} className={`${fieldClass} mt-1`}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Retention (days)<input required type="number" min="1" max="36500" value={days} onChange={(event) => setDays(event.target.value)} placeholder="Not configured" className={`${fieldClass} mt-1`} /></label>
        <label className="flex items-center gap-2 pb-2 text-xs font-semibold"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />Apply to new uploads</label>
        <button type="submit" disabled={saving || !days} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save policy"}</button>
      </form>
      <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">{policies.length ? `${policies.length} category policies configured` : "No retention policies configured."}</p>
    </details>
  )
}

function RequiredDocuments({ data }) {
  if (!data) return null
  const { summary, requirements } = data
  return (
    <section className={`${panelClass} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">Required documents</h2><p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Configured by HR for your department</p></div><p className="text-xs font-semibold">{summary?.verified || 0} / {summary?.total || 0} verified</p></div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{requirements.map((item) => <div key={item.category} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-900"><span className="min-w-0"><span className="block truncate font-semibold">{item.category}</span><span className="text-xs text-slate-600 dark:text-slate-300">Due {formatDate(item.dueDate)}{item.overdue ? " · overdue" : ""}</span></span><DocumentStatus document={{ verificationStatus: item.status }} /></div>)}{!requirements.length && <p className="text-sm text-slate-600 dark:text-slate-300">No document requirements have been configured.</p>}</div>
    </section>
  )
}

function DocumentRequirementSettings({ requirements, departments, onSaved }) {
  const [category, setCategory] = useState(categories[0])
  const [department, setDepartment] = useState("")
  const [dueWithinDays, setDueWithinDays] = useState(30)
  const [active, setActive] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const policy = requirements.find((item) => item.category === category && (item.department || "") === department)
    setDueWithinDays(policy?.dueWithinDays ?? 30)
    setActive(policy?.active ?? true)
  }, [category, department, requirements])

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    try {
      await saveDocumentRequirement(category, { department, dueWithinDays: Number(dueWithinDays), active })
      toast.success("Required document policy saved")
      onSaved().catch(() => toast.error("Policy was saved, but compliance could not refresh"))
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save required document policy")
    } finally {
      setSaving(false)
    }
  }

  return (
    <details className={`${panelClass} p-4`}>
      <summary className="cursor-pointer text-sm font-bold">Required document rules</summary>
      <form onSubmit={save} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr_auto_auto] xl:items-end">
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Document category<select value={category} onChange={(event) => setCategory(event.target.value)} className={`${fieldClass} mt-1`}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Department<select value={department} onChange={(event) => setDepartment(event.target.value)} className={`${fieldClass} mt-1`}><option value="">All departments</option>{departments.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Due within (days)<input type="number" min="0" max="3650" value={dueWithinDays} onChange={(event) => setDueWithinDays(event.target.value)} className={`${fieldClass} mt-1`} /></label>
        <label className="flex items-center gap-2 pb-2 text-xs font-semibold"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />Active</label>
        <button type="submit" disabled={saving} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save rule"}</button>
      </form>
      <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">{requirements.length} configured rules. Department-specific policies take precedence over company-wide rules.</p>
    </details>
  )
}

function RequirementCompliance({ rows, pagination, onPageChange }) {
  return (
    <section className={`${panelClass} overflow-hidden`}>
      <div className="border-b border-slate-200 p-4 dark:border-slate-700"><h2 className="font-bold">Required document compliance</h2><p className="mt-1 text-xs text-slate-600 dark:text-slate-300">Employee-level status only; private file contents are not shown.</p></div>
      {!rows.length ? <p className="p-5 text-sm text-slate-600 dark:text-slate-300">No employees or required-document policies are available in this scope.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-600 dark:text-slate-300 dark:bg-slate-900"><tr><th className="p-3">Employee</th><th className="p-3">Department</th><th className="p-3">Verified</th><th className="p-3">Missing</th><th className="p-3">Pending</th><th className="p-3">Correction</th><th className="p-3">Expired</th></tr></thead><tbody>{rows.map((row) => <tr key={row._id} className="border-t border-slate-100 dark:border-slate-700"><td className="p-3 font-semibold">{row.name}<span className="ml-2 text-xs text-slate-400">{row.employeeId}</span></td><td className="p-3">{row.department}</td><td className="p-3 text-emerald-700 dark:text-emerald-300">{row.verified} / {row.totalRequired}</td><td className="p-3">{row.missing}</td><td className="p-3">{row.pending}</td><td className="p-3">{row.rejected}</td><td className="p-3">{row.expired}</td></tr>)}</tbody></table></div>}
      {pagination?.totalPages > 1 && <div className="flex items-center justify-end gap-3 p-3 text-xs"><button type="button" disabled={pagination.page <= 1} onClick={() => onPageChange(pagination.page - 1)} className={buttonClass}>Previous</button><span>{pagination.page} / {pagination.totalPages}</span><button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => onPageChange(pagination.page + 1)} className={buttonClass}>Next</button></div>}
    </section>
  )
}

export default function Documents({ user, darkMode }) {
  const [documents, setDocuments] = useState([])
  const [folders, setFolders] = useState([])
  const [options, setOptions] = useState({ employees: [], departments: [] })
  const [overview, setOverview] = useState(null)
  const [retentionPolicies, setRetentionPolicies] = useState([])
  const [myRequirements, setMyRequirements] = useState(null)
  const [requirementPolicies, setRequirementPolicies] = useState([])
  const [complianceRows, setComplianceRows] = useState([])
  const [compliancePagination, setCompliancePagination] = useState(null)
  const [compliancePage, setCompliancePage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 })
  const [view, setView] = useState("")
  const [viewMode, setViewMode] = useState("grid")
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")
  const [folderFilter, setFolderFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [uploadData, setUploadData] = useState({
    title: "",
    category: "Personal",
    folder: "General",
    description: "",
    tags: "",
    expiryDate: "",
    employeeId: "",
    visibility: user.role === "Manager" ? "Department" : "Private",
    department: user.department || "",
    sharedWith: []
  })
  const [preview, setPreview] = useState(null)
  const [history, setHistory] = useState(null)
  const [versionTarget, setVersionTarget] = useState(null)
  const versionInput = useRef(null)
  const isHr = ["Admin", "HR"].includes(user.role)
  const canChooseEmployee = ["Admin", "HR", "Manager"].includes(user.role)

  const loadMetadata = useCallback(async () => {
    const requests = [getDocumentFolders(), getDocumentOverview()]
    if (isHr) requests.push(getRetentionPolicies(), getDocumentRequirements())
    if (user.role === "Employee") requests.push(getMyDocumentRequirements())
    if (["Admin", "HR", "Manager"].includes(user.role)) {
      requests.push(getDocumentRequirementCompliance({ page: compliancePage, limit: 10 }))
    }
    const responses = await Promise.all(requests)
    const [folderResponse, overviewResponse] = responses
    setFolders(folderResponse.data.folders || [])
    setOverview(overviewResponse.data.overview || null)
    let responseIndex = 2
    if (isHr) {
      setRetentionPolicies(responses[responseIndex].data.policies || [])
      setRequirementPolicies(responses[responseIndex + 1].data.requirements || [])
      responseIndex += 2
    }
    if (user.role === "Employee") setMyRequirements(responses[responseIndex].data)
    if (["Admin", "HR", "Manager"].includes(user.role)) {
      const complianceResponse = responses[responseIndex]
      setComplianceRows(complianceResponse.data.employees || [])
      setCompliancePagination(complianceResponse.data.pagination || null)
    }
  }, [compliancePage, isHr, user.role])

  const loadDocuments = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await listDocuments({
        page,
        limit: 12,
        search,
        category: categoryFilter || undefined,
        folder: folderFilter || undefined,
        status: statusFilter || undefined,
        view,
        includeArchived: view === "archived" ? "true" : undefined
      })
      setDocuments(data.documents || [])
      setPagination(data.pagination || { total: 0, totalPages: 0 })
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load documents")
    } finally {
      setLoading(false)
    }
  }, [categoryFilter, folderFilter, page, search, statusFilter, view])

  const refresh = useCallback(async () => {
    const results = await Promise.allSettled([loadDocuments(), loadMetadata()])
    if (results.some((result) => result.status === "rejected")) {
      toast.error("The document action completed, but some library details could not refresh")
    }
  }, [loadDocuments, loadMetadata])

  useEffect(() => {
    loadDocuments()
  }, [loadDocuments])

  useEffect(() => {
    let active = true
    async function loadOptions() {
      if (!canChooseEmployee) return
      try {
        const { data } = await getDocumentOptions()
        if (active) setOptions({ employees: data.employees || [], departments: data.departments || [] })
      } catch (error) {
        if (active) toast.error(error.response?.data?.message || "Unable to load document upload options")
      }
    }
    loadOptions()
    loadMetadata().catch((error) => toast.error(error.response?.data?.message || "Unable to load document library details"))
    return () => { active = false }
  }, [canChooseEmployee, loadMetadata])

  useEffect(() => () => {
    if (preview?.url) URL.revokeObjectURL(preview.url)
  }, [preview])

  const title = useMemo(() => ({held:"Legal holds",retention:"Retention reviews due"})[view] || views.find((item) => item.value === view)?.label || "All Documents", [view])

  async function handleUpload(event) {
    event.preventDefault()
    const form = event.currentTarget
    const files = selectedFiles.length ? selectedFiles : form.elements.files.files
    if (!files?.length) {
      toast.error("Choose one or more files")
      return
    }
    const formData = new FormData()
    for (const file of files) formData.append("files", file)
    Object.entries(uploadData).forEach(([key, value]) => {
      if (key === "employeeId" && ["Company", "Department"].includes(uploadData.visibility)) return
      if (key === "sharedWith") {
        value.forEach((id) => formData.append("sharedWith", id))
      } else if (value !== "" && value !== null && value !== undefined) {
        formData.append(key, value)
      }
    })
    setUploading(true)
    try {
      await uploadDocuments(formData)
      toast.success(files.length === 1 ? "Document uploaded" : `${files.length} documents uploaded`)
      form.reset()
      setSelectedFiles([])
      setUploadData((current) => ({ ...current, title: "", description: "", tags: "", expiryDate: "", employeeId: "" }))
      await refresh()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to upload documents")
    } finally {
      setUploading(false)
    }
  }

  async function openPreview(document) {
    const version = document.versions?.find((item) => item.version === document.currentVersion)
    if (!version || !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(version.mimeType)) {
      toast.error("Preview is available for PDF and image files only")
      return
    }
    try {
      const { data } = await getDocumentContent(document._id, "preview", version.version)
      setPreview({
        title: document.title,
        fileName: version.originalName,
        mimeType: version.mimeType,
        url: URL.createObjectURL(data)
      })
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to preview document")
    }
  }

  async function download(document, version=document.currentVersion) {
    try {
      const { data } = await getDocumentContent(document._id, "download",version)
      const url = URL.createObjectURL(data)
      const link = window.document.createElement("a")
      link.href = url
      link.download = document.versions?.find((item) => item.version === version)?.originalName || document.title
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to download document")
    }
  }

  async function star(document) {
    try {
      const { data } = await toggleDocumentStar(document._id)
      setDocuments((current) => current.map((item) => item._id === document._id
        ? { ...item, isStarred: data.starred }
        : item))
      if (view === "starred" && !data.starred) await loadDocuments()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update starred documents")
    }
  }

  async function reviewDocument(document, status) {
    let remarks = ""
    if (["Rejected", "Resubmission Required"].includes(status)) {
      remarks = window.prompt("Explain the required correction (at least 8 characters)")
      if (remarks === null) return
    } else if (!window.confirm(`Mark "${document.title}" as ${status.toLowerCase()}?`)) {
      return
    }
    try {
      await verifyDocument(document._id, { status, remarks })
      toast.success(`Document ${status.toLowerCase()}`)
      await loadDocuments()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update verification status")
    }
  }

  async function toggleHold(document) {
    const reference=window.prompt((document.legalHold?"Release":"Place")+" hold · enter the approved review reference")
    if(!reference)return
    try{
      await changeHold(document._id,!document.legalHold,reference)
      await refresh()
    }catch(error){toast.error(error.response?.data?.message || "Unable to change hold")}
  }

  async function archive(document) {
    if (!window.confirm(`Archive "${document.title}"? It will be retained and can still be found in Archived Documents.`)) return
    try {
      await archiveDocument(document._id)
      toast.success("Document archived")
      await refresh()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to archive document")
    }
  }

  async function openHistory(document) {
    try {
      const { data } = await getDocumentHistory(document._id)
      setHistory({...data,document})
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load document history")
    }
  }

  async function uploadVersion(event) {
    const file = event.target.files?.[0]
    if (!file || !versionTarget) return
    try {
      await addDocumentVersion(versionTarget._id, file)
      toast.success("New document version uploaded for verification")
      setVersionTarget(null)
      event.target.value = ""
      await refresh()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to upload document version")
    }
  }

  async function reloadRetention() {
    await loadMetadata()
  }

  function updateUpload(key, value) {
    setUploadData((current) => ({ ...current, [key]: value }))
  }

  function changeView(nextView) {
    setView(nextView)
    setPage(1)
  }

  const documentCard = (document) => {
    const currentVersion = document.versions?.find((item) => item.version === document.currentVersion)
    const isStarred = document.isStarred
    const employeeId = document.employee?._id || document.employee
    const isOwner = String(employeeId || "") === String(user._id)
    const editable = !document.archivedAt && !document.legalHold
    const canReplace = editable && (isHr || isOwner && document.visibility === "Private")
    const isExpiringSoon = document.expiryDate &&
      new Date(document.expiryDate) >= new Date() &&
      new Date(document.expiryDate) <= new Date(Date.now() + 30 * 86400000)
    return (
      <article key={document._id} className={`${panelClass} flex min-w-0 flex-col p-4 transition hover:-translate-y-0.5 hover:shadow-md ${viewMode === "list" ? "sm:flex-row sm:items-center sm:gap-4" : ""}`}>
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"><FileText size={20} /></div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-bold">{document.title}</h3>
            <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-300">{displayName(document.employee)} · {document.category}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2"><DocumentStatus document={document} />{document.visibility !== "Private" && <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300"><Share2 size={12} />{document.visibility}</span>}{isExpiringSoon && <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Expiring soon</span>}</div>
          </div>
          <button type="button" aria-label={isStarred ? "Remove from starred" : "Add to starred"} onClick={() => star(document)} className={`rounded-lg p-2 ${isStarred ? "text-amber-500" : "text-slate-400 hover:text-amber-500"}`}><Star size={17} fill={isStarred ? "currentColor" : "none"} /></button>
        </div>
        <div className={`mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300 ${viewMode === "list" ? "sm:mt-0 sm:w-48 sm:flex-col sm:items-start" : ""}`}>
          <span>{formatBytes(currentVersion?.size)} · v{document.currentVersion}</span><span>Added {formatDate(document.createdAt)}</span><span>Expires {formatDate(document.expiryDate)}</span>
        </div>
        <div className={`mt-4 flex flex-wrap gap-2 ${viewMode === "list" ? "sm:mt-0 sm:justify-end" : ""}`}>
          <button type="button" onClick={() => openPreview(document)} className={buttonClass} aria-label={`Preview ${document.title}`}><Eye size={15} />Preview</button>
          <button type="button" onClick={() => download(document)} className={buttonClass} aria-label={`Download ${document.title}`}><Download size={15} /></button>
          {canReplace && !document.archivedAt && <button type="button" onClick={() => { setVersionTarget(document); versionInput.current?.click() }} className={buttonClass} aria-label={`Upload a new version of ${document.title}`}><Upload size={15} />Version</button>}
          {isHr && document.retentionUntil && <span>Review {formatDate(document.retentionUntil)}</span>}
          {document.legalHold && <strong>On hold</strong>}
          {user.role==="Admin" && !document.archivedAt && <button type="button" className={buttonClass} onClick={()=>toggleHold(document)}>{document.legalHold?"Release hold":"Place hold"}</button>}
          {isHr && editable && ["Rejected","Resubmission Required","Not Required"].map(decision=><button key={decision} type="button" className={buttonClass} onClick={()=>reviewDocument(document,decision)}>{decision}</button>)}
          {isHr && editable && <button type="button" onClick={() => reviewDocument(document, "Verified")} className={buttonClass} aria-label={`Verify ${document.title}`}><BadgeCheck size={15} />Verify</button>}
          {isHr && <button type="button" onClick={() => openHistory(document)} className={buttonClass} aria-label={`View history for ${document.title}`}><History size={15} /></button>}
          {isHr && editable && <button type="button" onClick={() => archive(document)} className={buttonClass} aria-label={`Archive ${document.title}`}><Archive size={15} /></button>}
        </div>
      </article>
    )
  }

  return (
    <main className="space-y-6 p-4 sm:p-6 lg:p-8">
      <input ref={versionInput} type="file" className="hidden" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp" onChange={uploadVersion} />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">Employee records</p><h1 className="mt-1 text-2xl font-bold tracking-tight">Document Library</h1><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Private employee documents with controlled sharing, verification and version history.</p></div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-[#152238] dark:text-slate-300"><HardDrive size={15} />{formatBytes(overview?.totalBytes)} stored</div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Documents", value: overview?.documentCount ?? "—", icon: FileText },
          { label: "Stored versions", value: overview?.versionCount ?? "—", icon: History },
          { label: "Pending verification", value: overview?.pendingVerification ?? "—", icon: ShieldCheck },
          { label: "Expiring in 30 days", value: overview?.expiringSoon ?? "—", icon: CalendarDays }
        ].map((item) => {
          const Icon = item.icon
          return <div key={item.label} className={`${panelClass} flex items-center gap-3 p-4`}><span className="rounded-xl bg-blue-50 p-2.5 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"><Icon size={18} /></span><div><p className="text-xs text-slate-600 dark:text-slate-300">{item.label}</p><p className="mt-1 text-xl font-bold">{item.value}</p></div></div>
        })}
      </section>

      {isHr && <RetentionSettings policies={retentionPolicies} onSaved={reloadRetention} />}
      {isHr && <DocumentRequirementSettings requirements={requirementPolicies} departments={options.departments} onSaved={loadMetadata} />}
      {user.role === "Employee" && <RequiredDocuments data={myRequirements} />}
      {["Admin", "HR", "Manager"].includes(user.role) && <RequirementCompliance rows={complianceRows} pagination={compliancePagination} onPageChange={setCompliancePage} />}

      <section className={`${panelClass} p-4 sm:p-5`}>
        <div className="mb-4 flex items-center gap-2"><Upload size={18} className="text-blue-600" /><h2 className="font-bold">Add documents</h2></div>
        <form onSubmit={handleUpload} className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Title<input name="title" value={uploadData.title} onChange={(event) => updateUpload("title", event.target.value)} maxLength={180} placeholder="Defaults to file name" className={`${fieldClass} mt-1`} /></label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Category<select value={uploadData.category} onChange={(event) => { const category = event.target.value; setUploadData((current) => ({ ...current, category, visibility: sensitiveCategories.has(category) ? "Private" : current.visibility })) }} className={`${fieldClass} mt-1`}>{categories.filter((item) => user.role !== "Employee" || !["Company Policy", "Department Document"].includes(item)).filter((item) => user.role !== "Manager" || !sensitiveCategories.has(item)).map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Folder<input value={uploadData.folder} onChange={(event) => updateUpload("folder", event.target.value)} maxLength={100} className={`${fieldClass} mt-1`} /></label>
          {isHr && ["Private", "Shared"].includes(uploadData.visibility) && <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Employee<select value={uploadData.employeeId} onChange={(event) => updateUpload("employeeId", event.target.value)} className={`${fieldClass} mt-1`}><option value="">Company / department document</option>{options.employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId} · {employee.department}</option>)}</select></label>}
          {canChooseEmployee && <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Visibility<select value={uploadData.visibility} onChange={(event) => updateUpload("visibility", event.target.value)} className={`${fieldClass} mt-1`}>{(isHr ? ["Private", "Shared", "Department", "Company"] : user.role === "Manager" ? ["Department"] : ["Private"]).map((item) => <option key={item}>{item}</option>)}</select></label>}
          {uploadData.visibility === "Department" && canChooseEmployee && <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Department<select value={uploadData.department} onChange={(event) => updateUpload("department", event.target.value)} className={`${fieldClass} mt-1`}><option value="">Select department</option>{options.departments.map((item) => <option key={item}>{item}</option>)}</select></label>}
          {uploadData.visibility === "Shared" && isHr && <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 md:col-span-2">Share with (select multiple)<select multiple value={uploadData.sharedWith} onChange={(event) => updateUpload("sharedWith", [...event.target.selectedOptions].map((option) => option.value))} className={`${fieldClass} mt-1 min-h-24`}>{options.employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId}</option>)}</select></label>}
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Expiry date (optional)<input type="date" value={uploadData.expiryDate} onChange={(event) => updateUpload("expiryDate", event.target.value)} className={`${fieldClass} mt-1`} /></label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Tags (comma separated)<input value={uploadData.tags} onChange={(event) => updateUpload("tags", event.target.value)} placeholder="identity, verified" className={`${fieldClass} mt-1`} /></label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 md:col-span-2">Description<textarea value={uploadData.description} onChange={(event) => updateUpload("description", event.target.value)} maxLength={2000} rows={2} className={`${fieldClass} mt-1`} /></label>
          <label onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); setSelectedFiles([...event.dataTransfer.files]) }} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-blue-300 bg-blue-50/50 px-3 py-2 text-xs font-semibold text-blue-800 dark:border-blue-800 dark:bg-blue-950/20 dark:text-blue-200 md:col-span-2"><Upload size={17} /><span className="flex-1">{selectedFiles.length ? `${selectedFiles.length} file(s) selected` : "Drop files here or choose PDF, DOC/DOCX, PNG, JPG or WebP (up to 10 files, 15 MB each)"}</span><input name="files" type="file" multiple accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp" onChange={(event) => setSelectedFiles([...event.target.files])} className="max-w-40 text-[11px]" /></label>
          <div className="flex items-end md:col-span-2 xl:col-span-4"><button type="submit" disabled={uploading} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{uploading ? <><LoaderCircle size={16} className="animate-spin" />Uploading...</> : <><Upload size={16} />Upload documents</>}</button></div>
        </form>
        <p className="mt-3 text-[11px] text-slate-600 dark:text-slate-300">Uploads are private by default, signature-checked, stored outside public web paths and logged when previewed or downloaded. Sensitive employment documents cannot be shared.</p>
      </section>

      <section className={`${panelClass} overflow-hidden`}>
        <div className="border-b border-slate-200 p-4 dark:border-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="font-bold">{view === "archived" ? "Archived Documents" : title}</h2><p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{pagination.total || 0} matching documents</p></div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setViewMode("grid")} aria-label="Grid view" aria-pressed={viewMode === "grid"} className={`${buttonClass} ${viewMode === "grid" ? "border-blue-300 text-blue-700" : ""}`}><Grid2X2 size={16} /></button>
              <button type="button" onClick={() => setViewMode("list")} aria-label="List view" aria-pressed={viewMode === "list"} className={`${buttonClass} ${viewMode === "list" ? "border-blue-300 text-blue-700" : ""}`}><List size={16} /></button>
              {isHr && <button type="button" onClick={() => changeView(view === "archived" ? "" : "archived")} className={buttonClass}><Archive size={15} />{view === "archived" ? "Active" : "Archived"}</button>}
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(220px,2fr)_1fr_1fr_1fr]">
            <label className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search title, folder or tags" className={`${fieldClass} pl-9`} /></label>
            <select aria-label="Filter by category" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1) }} className={fieldClass}><option value="">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="Filter by folder" value={folderFilter} onChange={(event) => { setFolderFilter(event.target.value); setPage(1) }} className={fieldClass}><option value="">All folders</option>{folders.map((item) => <option key={item}>{item}</option>)}</select>
            <select aria-label="Filter by verification status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }} className={fieldClass}><option value="">All statuses</option>{["Pending Verification", "Verified", "Rejected", "Resubmission Required", "Expired"].map((item) => <option key={item}>{item}</option>)}</select>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{[...views,...(isHr?[{value:"held",label:"Legal holds"},{value:"retention",label:"Retention reviews due"}]:[])].map((item) => <button key={item.value} type="button" onClick={() => changeView(item.value)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${view === item.value ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"}`}>{item.label}</button>)}</div>
        </div>
        {loading ? <div role="status" className="flex min-h-48 items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-300"><LoaderCircle size={18} className="animate-spin" />Loading documents...</div>
          : !documents.length
            ? <div className="flex min-h-48 flex-col items-center justify-center p-8 text-center"><FolderOpen size={30} className="text-slate-300" /><h3 className="mt-3 font-semibold">No documents found</h3><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Try another view or upload a document to get started.</p></div>
            : <div className={`grid gap-3 p-4 ${viewMode === "grid" ? "md:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"}`}>{documents.map(documentCard)}</div>}
        {pagination.totalPages > 1 && <footer className="flex items-center justify-end gap-3 border-t border-slate-200 p-3 text-xs dark:border-slate-700"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className={buttonClass}><ChevronLeft size={15} />Previous</button><span>{page} / {pagination.totalPages}</span><button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)} className={buttonClass}>Next<ChevronRight size={15} /></button></footer>}
      </section>

      {preview && <DocumentPreview preview={preview} onClose={() => setPreview(null)} />}
      {history && <DocumentHistory download={download} history={history} onClose={() => setHistory(null)} />}
      {darkMode && <span className="sr-only">Dark theme enabled</span>}
    </main>
  )
}
