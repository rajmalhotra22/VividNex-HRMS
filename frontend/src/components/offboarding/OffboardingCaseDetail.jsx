import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Download,
  FileText,
  Laptop,
  LoaderCircle,
  RefreshCw,
  X
} from "lucide-react"
import toast from "react-hot-toast"

import api from "../../services/api"
import {
  getOffboardingDetails,
  updateClearance,
  uploadOffboardingFile
} from "../../services/offboardingService"
import { createOffboardingPdf } from "../../utils/offboardingPdf"

const cardClass = "rounded-2xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-[#111f35]"
const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
const sectionNames = ["Summary", "Clearances", "Handover", "Assets", "Interview", "Settlement", "Documents"]

function Panel({ title, children, action }) {
  return (
    <section className={`${cardClass} p-4 sm:p-5`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-bold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

function formatCurrency(paise) {
  if (!Number.isSafeInteger(paise)) return "—"
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  }).format(paise / 100)
}

function formatDate(value) {
  if (!value) return "—"
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return value
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  }).format(date)
}

function dateTimeLocal(value) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ""
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`
}

function fileNameFromResponse(response, fallback) {
  const disposition = response.headers?.["content-disposition"] || ""
  const match = /filename="?([^";]+)"?/i.exec(disposition)
  return match?.[1] || fallback
}

async function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const anchor = window.document.createElement("a")
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

function FileUpload({ recordId, category, relatedItem, onUploaded }) {
  const [busy, setBusy] = useState(false)
  async function upload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    formData.append("file", file)
    formData.append("category", category)
    if (relatedItem) formData.append("relatedItem", relatedItem)
    setBusy(true)
    try {
      await uploadOffboardingFile(recordId, formData)
      toast.success("Private document uploaded")
      await onUploaded()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to upload document")
    } finally {
      setBusy(false)
      event.target.value = ""
    }
  }
  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-blue-700 dark:border-slate-700 dark:text-blue-300">
      {busy ? <LoaderCircle size={14} className="animate-spin" /> : <FileText size={14} />}
      {busy ? "Uploading..." : "Upload evidence"}
      <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={upload} disabled={busy} className="sr-only" />
    </label>
  )
}

function DownloadFile({ fileId, fallback = "offboarding-document.pdf" }) {
  const [busy, setBusy] = useState(false)
  async function download() {
    setBusy(true)
    try {
      const response = await api.get(`/offboarding/files/${fileId}`, { responseType: "blob" })
      await saveBlob(response.data, fileNameFromResponse(response, fallback))
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to download private document")
    } finally {
      setBusy(false)
    }
  }
  return <button type="button" onClick={download} disabled={busy} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700">{busy ? <LoaderCircle size={13} className="animate-spin" /> : <Download size={13} />} Download</button>
}

function OffboardingCaseDetail({ record, user, darkMode, options, onRefresh, onClose }) {
  const isHr = ["Admin", "HR"].includes(user.role)
  const isManager = user.role === "Manager"
  const isEmployee = user.role === "Employee"
  const [activeSection, setActiveSection] = useState("Summary")
  const [details, setDetails] = useState(null)
  const [busy, setBusy] = useState(false)
  const [decision, setDecision] = useState("Approved")
  const [comments, setComments] = useState("")
  const [lastWorkingDate, setLastWorkingDate] = useState(
    record.notice?.confirmedLastWorkingDate ||
    record.notice?.managerRecommendedDate ||
    record.notice?.proposedLastWorkingDate ||
    ""
  )
  const [managerRecommendedDate, setManagerRecommendedDate] = useState(record.notice?.managerRecommendedDate || "")
  const [overrideReason, setOverrideReason] = useState("")
  const [draft, setDraft] = useState({
    exitType: record.exitType,
    reason: record.reason,
    resignationDate: record.resignationDate,
    remarks: record.remarks || "",
    handoverInformation: record.handoverInformation || "",
    earlyReleaseRequest: record.notice?.earlyReleaseRequested || false,
    earlyReleaseReason: record.notice?.earlyReleaseReason || ""
  })

  const loadDetails = useCallback(async () => {
    const result = await getOffboardingDetails(record._id)
    setDetails(result)
    setLastWorkingDate((current) =>
      current || record.notice?.confirmedLastWorkingDate || record.notice?.proposedLastWorkingDate || ""
    )
  }, [record._id, record.notice?.confirmedLastWorkingDate, record.notice?.proposedLastWorkingDate])

  useEffect(() => {
    let active = true
    getOffboardingDetails(record._id)
      .then((result) => { if (active) setDetails(result) })
      .catch((error) => toast.error(error.response?.data?.message || "Unable to load exit details"))
    return () => { active = false }
  }, [record._id])

  async function refreshDetails() {
    await loadDetails()
    await onRefresh?.()
  }

  async function runAction(path, payload, successMessage) {
    setBusy(true)
    try {
      const { data } = await api.post(`/offboarding/${record._id}/${path}`, payload)
      toast.success(successMessage)
      await refreshDetails()
      return data
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to complete this action")
      return null
    } finally {
      setBusy(false)
    }
  }

  async function updateInterview(payload, successMessage) {
    setBusy(true)
    try {
      await api.patch(`/offboarding/${record._id}/interview`, payload)
      toast.success(successMessage)
      await refreshDetails()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update exit interview")
    } finally {
      setBusy(false)
    }
  }

  async function updateSettlementVisibility(visible) {
    setBusy(true)
    try {
      await api.patch(`/offboarding/${record._id}/settlement/visibility`, { visible: !visible })
      toast.success(visible ? "Settlement access withdrawn" : "Settlement shared with employee")
      await refreshDetails()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update settlement visibility")
    } finally {
      setBusy(false)
    }
  }

  async function saveDraft(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await api.patch(`/offboarding/${record._id}`, draft)
      toast.success("Offboarding draft updated")
      await refreshDetails()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update draft")
    } finally {
      setBusy(false)
    }
  }

  async function saveClearance(item, status) {
    setBusy(true)
    try {
      await updateClearance(record._id, item._id, {
        status,
        remarks: item._editRemarks ?? item.remarks ?? ""
      })
      toast.success("Clearance updated")
      await refreshDetails()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update clearance")
    } finally {
      setBusy(false)
    }
  }

  const transfer = details?.handover?.transfer
  const clearanceItems = details?.clearance?.clearance?.items || []
  const interview = details?.interview?.interview
  const settlement = details?.settlement?.settlement
  const assets = details?.assets?.assets || []
  const documents = details?.documents?.documents || []
  const sections = useMemo(() => sectionNames.filter((section) => {
    if (section === "Settlement" && isManager) return false
    return true
  }), [isManager])

  async function downloadIssuedDocument(documentId, type, version) {
    setBusy(true)
    try {
      const { data } = await api.get(`/offboarding/${record._id}/documents/${documentId}/data`)
      const blob = await createOffboardingPdf(data.document)
      await saveBlob(blob, `${type.toLowerCase().replaceAll(" ", "-")}-v${version}.pdf`)
      toast.success("Official exit document downloaded")
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Unable to download exit document")
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`${cardClass} overflow-hidden`}>
      <header className="flex flex-col gap-3 border-b border-slate-200 bg-[#0B1B36] px-4 py-4 text-white dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-200">Offboarding case · {record.employeeSnapshot?.employeeId}</p>
          <h2 className="mt-1 text-lg font-bold">{record.employeeSnapshot?.name}</h2>
          <p className="mt-1 text-xs text-blue-100/80">{record.employeeSnapshot?.designation} · {record.employeeSnapshot?.department} · {record.status}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={refreshDetails} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold hover:bg-white/10"><RefreshCw size={14} /> Refresh</button>
          {onClose && <button type="button" onClick={onClose} aria-label="Close offboarding details" className="rounded-lg p-2 hover:bg-white/10"><X size={18} /></button>}
        </div>
      </header>

      <nav className="flex gap-1 overflow-x-auto border-b border-slate-100 p-2 dark:border-slate-700" aria-label="Offboarding case details">
        {sections.map((section) => (
          <button key={section} type="button" onClick={() => setActiveSection(section)} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${activeSection === section ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}>{section}</button>
        ))}
      </nav>

      <div className="max-h-[76vh] space-y-4 overflow-y-auto p-4 sm:p-6">
        {!details ? (
          <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500"><LoaderCircle size={17} className="animate-spin" />Loading private exit details...</div>
        ) : (
          <>
            {activeSection === "Summary" && (
              <div className="space-y-4">
                <Panel title="Exit summary" darkMode={darkMode}>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      ["Request type", record.exitType],
                      ["Reason", record.reason],
                      ["Resignation date", formatDate(record.resignationDate)],
                      ["Proposed last working day", formatDate(record.notice?.proposedLastWorkingDate)],
                      ["Confirmed last working day", formatDate(record.notice?.confirmedLastWorkingDate)],
                      ["Notice policy", record.notice?.noticeDays ? `${record.notice.noticeDays} ${record.notice.calendarType}` : "Awaiting HR policy"],
                      ["Notice progress", details.progress?.progress ? `${details.progress.progress.completionPercentage}%` : "Not available"]
                    ].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900"><p className="text-[11px] font-medium text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold">{value || "—"}</p></div>)}
                  </div>
                  {record.notice?.overrideReason && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">Date override reason: {record.notice.overrideReason}</p>}
                  {record.remarks && <div className="mt-3"><p className="text-xs font-semibold text-slate-500">Remarks</p><p className="mt-1 whitespace-pre-wrap text-sm">{record.remarks}</p></div>}
                  {record.history?.length > 0 && (
                    <div className="mt-5">
                      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Workflow history</h4>
                      <ol className="mt-3 space-y-3 border-l border-slate-200 pl-4 dark:border-slate-700">
                        {record.history.slice().reverse().map((entry) => <li key={entry._id} className="relative"><span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-blue-500" /><p className="text-sm font-semibold">{entry.action}</p>{entry.comments && <p className="mt-1 text-xs text-slate-500">{entry.comments}</p>}<p className="mt-1 text-[10px] text-slate-400">{formatDate(entry.createdAt)} · {entry.fromStatus} → {entry.toStatus}</p></li>)}
                      </ol>
                    </div>
                  )}
                </Panel>

                {isEmployee && ["Draft", "Changes Requested"].includes(record.status) && (
                  <Panel title="Edit resignation request" darkMode={darkMode}>
                    <form onSubmit={saveDraft} className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-semibold text-slate-500">Resignation date<input required type="date" value={draft.resignationDate} onChange={(event) => setDraft({ ...draft, resignationDate: event.target.value })} className={`${inputClass} mt-1`} /></label>
                      <label className="text-xs font-semibold text-slate-500">Reason<select value={draft.reason} onChange={(event) => setDraft({ ...draft, reason: event.target.value })} className={`${inputClass} mt-1`}>{["Career Growth", "Higher Education", "Personal Reasons", "Relocation", "Compensation", "Work-Life Balance", "Other", "Prefer Not to Disclose"].map((item) => <option key={item}>{item}</option>)}</select></label>
                      <label className="text-xs font-semibold text-slate-500 sm:col-span-2">Remarks<textarea maxLength={2000} value={draft.remarks} onChange={(event) => setDraft({ ...draft, remarks: event.target.value })} className={`${inputClass} mt-1 min-h-20`} /></label>
                      <label className="text-xs font-semibold text-slate-500 sm:col-span-2">Handover information<textarea maxLength={5000} value={draft.handoverInformation} onChange={(event) => setDraft({ ...draft, handoverInformation: event.target.value })} className={`${inputClass} mt-1 min-h-20`} /></label>
                      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={draft.earlyReleaseRequest} onChange={(event) => setDraft({ ...draft, earlyReleaseRequest: event.target.checked })} />Request early release</label>
                      {draft.earlyReleaseRequest && <label className="text-xs font-semibold text-slate-500 sm:col-span-2">Early release reason<textarea required minLength={8} maxLength={1000} value={draft.earlyReleaseReason} onChange={(event) => setDraft({ ...draft, earlyReleaseReason: event.target.value })} className={`${inputClass} mt-1 min-h-16`} /></label>}
                      <div className="flex flex-wrap gap-2 sm:col-span-2">
                        <button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Save draft"}</button>
                        <button type="button" disabled={busy} onClick={() => runAction("submit", { earlyReleaseRequest: draft.earlyReleaseRequest, earlyReleaseReason: draft.earlyReleaseReason }, "Resignation request submitted")} className="rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-700 dark:border-blue-900 dark:text-blue-300">Submit for approval</button>
                        <button type="button" disabled={busy} onClick={() => {
                          const reason = window.prompt("Why are you cancelling this unsubmitted request?")
                          if (reason) runAction("cancel", { reason }, "Draft cancelled")
                        }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-700">Cancel draft</button>
                      </div>
                    </form>
                  </Panel>
                )}

                {isManager && ["Submitted", "Manager Review"].includes(record.status) && (
                  <Panel title="Manager review" darkMode={darkMode}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <select value={decision} onChange={(event) => setDecision(event.target.value)} className={inputClass}><option>Approved</option><option>Changes Requested</option></select>
                      <label className="text-xs font-semibold text-slate-500">Recommended last working date<input type="date" value={managerRecommendedDate} onChange={(event) => setManagerRecommendedDate(event.target.value)} className={`${inputClass} mt-1`} /></label>
                      <textarea value={comments} onChange={(event) => setComments(event.target.value)} maxLength={2000} placeholder="Comments or requested changes" className={`${inputClass} min-h-16 sm:col-span-2`} />
                      <button type="button" disabled={busy || (decision === "Changes Requested" && comments.trim().length < 8)} onClick={() => runAction("manager-review", { decision, comments, managerRecommendedDate }, "Manager review recorded")} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">{busy ? "Saving..." : "Submit review"}</button>
                    </div>
                  </Panel>
                )}

                {isHr && ["Submitted", "HR Review", "Manager Review"].includes(record.status) && (
                  <Panel title="HR approval" darkMode={darkMode}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <select value={decision} onChange={(event) => setDecision(event.target.value)} className={inputClass}><option>Approved</option><option>Changes Requested</option></select>
                      {decision === "Approved" && <label className="text-xs font-semibold text-slate-500">Confirmed last working date<input type="date" value={lastWorkingDate} onChange={(event) => setLastWorkingDate(event.target.value)} className={`${inputClass} mt-1`} /></label>}
                      {decision === "Approved" && lastWorkingDate !== record.notice?.proposedLastWorkingDate && <label className="text-xs font-semibold text-slate-500 sm:col-span-2">Override reason (minimum 20 characters)<textarea value={overrideReason} onChange={(event) => setOverrideReason(event.target.value)} className={`${inputClass} mt-1 min-h-16`} /></label>}
                      <label className="text-xs font-semibold text-slate-500 sm:col-span-2">HR comments<textarea value={comments} onChange={(event) => setComments(event.target.value)} maxLength={2000} placeholder={decision === "Changes Requested" ? "Explain required changes" : "Approval comments"} className={`${inputClass} mt-1 min-h-16`} /></label>
                      <div className="sm:col-span-2"><button type="button" disabled={busy || (decision === "Changes Requested" && comments.trim().length < 8) || (decision === "Approved" && lastWorkingDate !== record.notice?.proposedLastWorkingDate && overrideReason.trim().length < 20)} onClick={() => runAction("hr-review", { decision, comments, confirmedLastWorkingDate: lastWorkingDate, overrideReason }, "HR decision recorded")} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Save HR decision"}</button></div>
                    </div>
                  </Panel>
                )}

                {isHr && ["Notice Period", "Clearance In Progress", "Settlement Review", "Exit Ready"].includes(record.status) && (
                  <Panel title="Workflow controls" darkMode={darkMode}>
                    <div className="flex flex-wrap gap-2">
                      {record.status === "Notice Period" && <button type="button" disabled={busy} onClick={() => runAction("workflow/advance", { nextStatus: "Clearance In Progress" }, "Clearance stage started")} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Begin clearance</button>}
                      {record.status === "Clearance In Progress" && <button type="button" disabled={busy} onClick={() => runAction("workflow/advance", { nextStatus: "Settlement Review" }, "Settlement review started")} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Advance to settlement review</button>}
                      {record.status === "Settlement Review" && <button type="button" disabled={busy} onClick={() => runAction("workflow/advance", { nextStatus: "Exit Ready" }, "Exit marked ready")} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Mark exit ready</button>}
                    </div>
                    {record.status === "Exit Ready" && (
                      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/20">
                        <p className="text-sm font-bold text-amber-800 dark:text-amber-200">Account deactivation</p>
                        <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">Requires completed clearances, recorded final settlement, and the reached last working date. This action revokes the employee session.</p>
                        <button type="button" disabled={busy} onClick={() => {
                          const employeeId = window.prompt(`Enter ${record.employeeSnapshot?.employeeId} to confirm account deactivation`)
                          if (employeeId) runAction("deactivate", { confirmation: true, employeeId }, "Employee account deactivated")
                        }} className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white">Deactivate employee account</button>
                      </div>
                    )}
                  </Panel>
                )}

                {isEmployee && !["Draft", "Changes Requested", "Withdrawn", "Cancelled", "Completed"].includes(record.status) && (
                  <Panel title="Employee actions" darkMode={darkMode}>
                    <div className="flex flex-wrap gap-2">
                      {["Submitted", "Manager Review", "HR Review", "Notice Period"].includes(record.status) && <button type="button" disabled={busy} onClick={() => {
                        const reason = window.prompt("Provide a reason for requesting resignation withdrawal")
                        if (reason) runAction("withdrawal", { reason }, "Withdrawal requested")
                      }} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700">Request withdrawal</button>}
                      {["Notice Period", "Clearance In Progress"].includes(record.status) && <button type="button" disabled={busy} onClick={() => {
                        const reason = window.prompt("Provide a reason for requesting early release")
                        if (reason) runAction("early-release", { reason }, "Early release requested")
                      }} className="rounded-xl border border-amber-200 px-4 py-2 text-sm font-semibold text-amber-700 dark:border-amber-900 dark:text-amber-300">Request early release</button>}
                      {record.status === "Notice Period" && !record.notice?.buyoutRequested && <button type="button" disabled={busy} onClick={() => {
                        const reason = window.prompt("Provide a reason for requesting a notice buyout. No amount is calculated automatically.")
                        if (reason) runAction("buyout", { reason }, "Notice buyout request submitted")
                      }} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700">Request notice buyout</button>}
                    </div>
                  </Panel>
                )}

                {isHr && record.notice?.buyoutRequested && record.notice.buyoutDecision === "Pending" && (
                  <Panel title="Notice buyout request" darkMode={darkMode}>
                    <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">{record.notice.buyoutReason}</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={busy} onClick={() => {
                        const reason = window.prompt("Document the approval decision")
                        if (reason) runAction("buyout/decision", { decision: "Approved", comments: reason }, "Notice buyout decision recorded")
                      }} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Approve request</button>
                      <button type="button" disabled={busy} onClick={() => {
                        const reason = window.prompt("Document why the buyout request is declined")
                        if (reason) runAction("buyout/decision", { decision: "Declined", comments: reason }, "Notice buyout decision recorded")
                      }} className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700">Decline request</button>
                    </div>
                    <p className="mt-3 text-xs text-slate-500">Approval records the decision only. No buyout amount, payroll adjustment, or payment is calculated.</p>
                  </Panel>
                )}

                {isHr && record.status === "Withdrawal Requested" && (
                  <Panel title="Withdrawal decision" darkMode={darkMode}>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={busy} onClick={() => runAction("withdrawal/decision", { decision: "Approved", comments: "Withdrawal approved by HR" }, "Withdrawal approved")} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">Approve withdrawal</button>
                      <button type="button" disabled={busy} onClick={() => {
                        const reason = window.prompt("Why is the withdrawal being declined?")
                        if (reason) runAction("withdrawal/decision", { decision: "Declined", comments: reason }, "Withdrawal decision recorded")
                      }} className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700">Decline withdrawal</button>
                    </div>
                  </Panel>
                )}

                {isHr && record.status === "Early Release Requested" && (
                  <Panel title="Early release decision" darkMode={darkMode}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-semibold text-slate-500">Approved date<input type="date" value={lastWorkingDate} onChange={(event) => setLastWorkingDate(event.target.value)} className={`${inputClass} mt-1`} /></label>
                      <textarea value={comments} onChange={(event) => setComments(event.target.value)} placeholder="Document the decision reason" className={`${inputClass} min-h-16`} />
                      <div className="flex gap-2 sm:col-span-2">
                        <button type="button" disabled={busy || comments.trim().length < 8} onClick={() => runAction("early-release/decision", { decision: "Approved", confirmedLastWorkingDate: lastWorkingDate, comments }, "Early release approved")} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Approve early release</button>
                        <button type="button" disabled={busy || comments.trim().length < 8} onClick={() => runAction("early-release/decision", { decision: "Declined", comments }, "Early release declined")} className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50">Decline</button>
                      </div>
                    </div>
                  </Panel>
                )}
              </div>
            )}

            {activeSection === "Clearances" && (
              <Panel title="Department clearances" darkMode={darkMode}>
                {!clearanceItems.length ? <p className="text-sm text-slate-500">Clearance checklist is created after the request is submitted.</p> : (
                  <div className="space-y-3">
                    {clearanceItems.map((item) => (
                      <div key={item._id} className="rounded-xl border border-slate-100 p-4 dark:border-slate-700">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div><p className="text-sm font-semibold">{item.name}</p><p className="mt-1 text-xs text-slate-500">{item.department} · {item.responsibleRole} · Due {formatDate(item.dueDate)}</p></div>
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold dark:bg-slate-800">{item.status}</span>
                        </div>
                        {item.remarks && <p className="mt-3 whitespace-pre-wrap text-xs text-slate-500">{item.remarks}</p>}
                        {isHr || isManager ? (
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <input defaultValue={item.remarks} onChange={(event) => { item._editRemarks = event.target.value }} maxLength={2000} placeholder="Completion evidence or comments" className={`${inputClass} min-w-48 flex-1`} />
                            <select defaultValue={item.status} onChange={(event) => { item._editStatus = event.target.value }} className={`${inputClass} w-auto`}>
                              {["Pending", "In Progress", "Cleared", "Action Required", "Not Applicable"].map((status) => <option key={status}>{status}</option>)}
                            </select>
                            <button type="button" disabled={busy} onClick={() => saveClearance(item, item._editStatus || item.status)} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Save status</button>
                            <FileUpload recordId={record._id} category="Clearance Evidence" relatedItem={item._id} onUploaded={refreshDetails} />
                          </div>
                        ) : null}
                        {isHr && item.evidenceFiles?.map((fileId) => <span key={fileId} className="mr-2 mt-2 inline-flex"><DownloadFile fileId={fileId} /></span>)}
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            )}

            {activeSection === "Handover" && (
              <div className="space-y-4">
                <Panel title="Knowledge transfer" darkMode={darkMode}>
                  <form onSubmit={async (event) => {
                    event.preventDefault()
                    const formElement = event.currentTarget
                    const formData = new FormData(formElement)
                    await runAction("handover", {
                      title: formData.get("title"),
                      description: formData.get("description"),
                      knowledgeArea: formData.get("knowledgeArea"),
                      dueDate: formData.get("dueDate"),
                      receivingEmployee: formData.get("receivingEmployee") || undefined
                    }, "Handover item added")
                    formElement.reset()
                  }} className="grid gap-2 sm:grid-cols-2">
                    <input name="title" required maxLength={160} placeholder="Handover item title" className={inputClass} />
                    <input name="knowledgeArea" maxLength={120} placeholder="Knowledge area" className={inputClass} />
                    <textarea name="description" maxLength={3000} placeholder="Knowledge, current state, handover instructions" className={`${inputClass} min-h-16`} />
                    <div className="space-y-2"><input name="dueDate" type="date" className={inputClass} /><select name="receivingEmployee" className={inputClass}><option value="">Select receiving employee (optional)</option>{(details.handoverOptions?.recipients || []).map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId}</option>)}</select></div>
                    <button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">Add handover item</button>
                  </form>
                  <div className="mt-4 space-y-3">
                    {(transfer?.items || []).map((item) => (
                      <div key={item._id} className="rounded-xl border border-slate-100 p-3 dark:border-slate-700">
                        <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.knowledgeArea || "General"} · Due {formatDate(item.dueDate)}</p></div><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">{item.status}</span></div>
                        {item.description && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-500">{item.description}</p>}
                        <p className="mt-2 text-xs text-slate-500">{item.receivingEmployee?.name ? `Receiving employee: ${item.receivingEmployee.name}` : ""}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {isEmployee && ["Pending", "In Progress"].includes(item.status) && <button type="button" disabled={busy} onClick={() => api.patch(`/offboarding/${record._id}/handover/${item._id}`, { status: "Completed", completionNotes: window.prompt("Add handover completion notes") || "" }).then(refreshDetails).catch((error) => toast.error(error.response?.data?.message || "Unable to complete handover"))} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">Mark complete</button>}
                          {isManager && item.status === "Completed" && <button type="button" disabled={busy} onClick={() => api.patch(`/offboarding/${record._id}/handover/${item._id}`, { status: "Accepted", completionNotes: "Accepted by assigned manager" }).then(() => { toast.success("Handover accepted"); return refreshDetails() }).catch((error) => toast.error(error.response?.data?.message || "Unable to accept handover"))} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Accept handover</button>}
                          <FileUpload recordId={record._id} category="Handover" relatedItem={item._id} onUploaded={refreshDetails} />
                          {item.documentFiles?.map((fileId) => <DownloadFile key={fileId} fileId={fileId} />)}
                        </div>
                      </div>
                    ))}
                    {!transfer?.items?.length && <p className="text-sm text-slate-500">No handover items have been assigned.</p>}
                  </div>
                </Panel>
                {isHr || isManager ? (
                  <Panel title="Individually approved task reassignment" darkMode={darkMode}>
                    <p className="mb-3 text-xs text-slate-500">Tasks are never bulk-transferred. Each reassignment is recorded with its previous and new owner.</p>
                    <form onSubmit={(event) => {
                      event.preventDefault()
                      const formData = new FormData(event.currentTarget)
                      const taskId = formData.get("taskId")
                      const newAssigneeId = formData.get("newAssigneeId")
                      if (window.confirm("Reassign this individual task and record the handover?")) {
                        runAction("handover/reassign-task", { taskId, newAssigneeId, confirm: true }, "Task reassigned")
                      }
                    }} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                      <select name="taskId" required className={inputClass}><option value="">Select an open task</option>{(details.handoverOptions?.tasks || []).map((task) => <option key={task._id} value={task._id}>{task.taskId} · {task.title} · {task.status}</option>)}</select>
                      <select name="newAssigneeId" required className={inputClass}><option value="">Select receiving employee</option>{(details.handoverOptions?.recipients || []).map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId}</option>)}</select>
                      <button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Reassign task</button>
                    </form>
                  </Panel>
                ) : null}
              </div>
            )}

            {activeSection === "Assets" && (
              <Panel title="Assigned company assets" darkMode={darkMode}>
                {!assets.length ? <p className="text-sm text-slate-500">No active asset allocations were found for this employee.</p> : <div className="space-y-3">
                  {assets.map((asset) => <div key={asset._id} className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3"><span className="rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300"><Laptop size={18} /></span><div><p className="text-sm font-semibold">{asset.assetName} · {asset.assetId}</p><p className="mt-1 text-xs text-slate-500">{asset.category} · {asset.condition} · {asset.status}</p>{asset.exitReturn?.remarks && <p className="mt-1 text-xs text-slate-500">Return notes: {asset.exitReturn.remarks}</p>}</div></div>
                    {isHr && <div className="flex flex-wrap items-center gap-2">
                      {asset.status !== "Returned" && <>
                        <select id={`condition-${asset._id}`} className={`${inputClass} w-auto`}><option>Good</option><option>Fair</option><option>Needs Repair</option><option>Damaged</option><option>Missing</option></select>
                        <button type="button" disabled={busy} onClick={() => { const condition = window.document.getElementById(`condition-${asset._id}`).value; const remarks = window.prompt("Record return condition and notes"); if (remarks && window.confirm(`Record ${asset.assetId} as returned?`)) runAction(`assets/${asset._id}/return`, { conditionAtReturn: condition, remarks, confirm: true }, "Asset return recorded") }} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">Record return</button>
                      </>}
                      {String(asset.exitReturn?.offboarding) === record._id && <FileUpload recordId={record._id} category="Asset Return Evidence" relatedItem={asset._id} onUploaded={refreshDetails} />}
                      {asset.exitReturn?.evidenceFiles?.map((fileId) => <DownloadFile key={fileId} fileId={fileId} />)}
                    </div>}
                  </div>)}
                </div>}
                {isHr && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/20 dark:text-amber-200">Asset issues are recorded for review only. No payroll deductions or financial recovery are created automatically.</p>}
              </Panel>
            )}

            {activeSection === "Interview" && (
              <div className="space-y-4">
                <Panel title="Confidential exit interview" darkMode={darkMode}>
                  {isHr && (
                    <form onSubmit={(event) => {
                      event.preventDefault()
                      const formData = new FormData(event.currentTarget)
                      setBusy(true)
                      api.put(`/offboarding/${record._id}/interview/schedule`, {
                        scheduledAt: formData.get("scheduledAt"),
                        durationMinutes: Number(formData.get("durationMinutes")),
                        interviewerId: formData.get("interviewerId"),
                        mode: formData.get("mode"),
                        meetingLink: formData.get("meetingLink"),
                        location: formData.get("location"),
                        notes: formData.get("notes")
                      }).then(async () => {
                        toast.success("Exit interview scheduled")
                        await refreshDetails()
                      }).catch((error) => toast.error(error.response?.data?.message || "Unable to schedule exit interview"))
                        .finally(() => setBusy(false))
                    }} className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-semibold text-slate-500">Date and time (Asia/Kolkata)<input required type="datetime-local" name="scheduledAt" defaultValue={interview?.scheduledAt ? dateTimeLocal(interview.scheduledAt) : ""} className={`${inputClass} mt-1`} /></label>
                      <label className="text-xs font-semibold text-slate-500">Duration<select name="durationMinutes" defaultValue={interview?.durationMinutes || 60} className={`${inputClass} mt-1`}>{[15, 30, 45, 60, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}</select></label>
                      <label className="text-xs font-semibold text-slate-500">Interviewer<select required name="interviewerId" defaultValue={interview?.interviewer?._id || ""} className={`${inputClass} mt-1`}><option value="">Select interviewer</option>{(options?.interviewers || []).map((person) => <option key={person._id} value={person._id}>{person.name} · {person.role}</option>)}</select></label>
                      <label className="text-xs font-semibold text-slate-500">Mode<select name="mode" defaultValue={interview?.mode || "Online"} className={`${inputClass} mt-1`}><option>Online</option><option>Offline</option></select></label>
                      <input name="meetingLink" type="url" placeholder="HTTPS meeting link (online)" defaultValue={interview?.meetingLink || ""} className={inputClass} />
                      <input name="location" placeholder="Interview location (offline)" defaultValue={interview?.location || ""} className={inputClass} />
                      <textarea name="notes" maxLength={3000} placeholder="Scheduling notes" defaultValue={interview?.notes || ""} className={`${inputClass} min-h-16 sm:col-span-2`} />
                      <button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">{interview?.scheduledAt ? "Reschedule interview" : "Schedule interview"}</button>
                    </form>
                  )}
                  {interview ? (
                    <div className="mt-4 rounded-xl border border-slate-100 p-4 dark:border-slate-700">
                      <p className="text-sm font-semibold">{interview.status} · {interview.mode || "Interview"} · {interview.durationMinutes || 60} min</p>
                      <p className="mt-1 text-xs text-slate-500">{interview.scheduledAt ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(interview.scheduledAt)) : "No interview scheduled"} · Asia/Kolkata</p>
                      {interview.interviewer?.name && <p className="mt-1 text-xs text-slate-500">Interviewer: {interview.interviewer.name}</p>}
                      {interview.meetingLink && <a className="mt-2 inline-block text-xs font-semibold text-blue-600" href={interview.meetingLink} target="_blank" rel="noreferrer">Open meeting link</a>}
                      {isHr && interview.status === "Scheduled" && <div className="mt-3 flex gap-2"><button type="button" onClick={() => {
                        const confidentialNotes = window.prompt("Record confidential HR interview notes")
                        if (confidentialNotes !== null) updateInterview({ status: "Completed", confidentialNotes }, "Interview marked complete")
                      }} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">Complete interview</button><button type="button" onClick={() => updateInterview({ status: "Cancelled" }, "Interview cancelled")} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">Cancel</button></div>}
                    </div>
                  ) : <p className="mt-4 text-sm text-slate-500">No interview has been scheduled.</p>}
                  {isEmployee && interview?.responses?.length > 0 && (
                    <form onSubmit={(event) => {
                      event.preventDefault()
                      const responses = interview.responses.map((item) => ({
                        id: item._id,
                        answer: event.currentTarget.elements[`answer-${item._id}`]?.value || item.answer || ""
                      }))
                      updateInterview({ employeeConsent: event.currentTarget.elements.consent.checked, responses }, "Exit interview responses submitted")
                    }} className="mt-4 space-y-3">
                      <div className="rounded-xl bg-blue-50 p-3 text-xs text-blue-800 dark:bg-blue-950/30 dark:text-blue-200">Your participation is voluntary. HR-only confidential notes are not visible here.</div>
                      {interview.responses.map((item) => <label key={item._id} className="block text-xs font-semibold text-slate-500">{item.question}{item.required && " *"}<textarea name={`answer-${item._id}`} maxLength={3000} defaultValue={item.answer} className={`${inputClass} mt-1 min-h-16`} /></label>)}
                      <label className="flex items-center gap-2 text-sm"><input required type="checkbox" name="consent" defaultChecked={interview.employeeConsent} />I consent to submit these exit interview responses to HR.</label>
                      <button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Submit responses</button>
                    </form>
                  )}
                  {isHr && interview?.confidentialNotes && <p className="mt-4 whitespace-pre-wrap rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/20 dark:text-amber-200">{interview.confidentialNotes}</p>}
                </Panel>
              </div>
            )}

            {activeSection === "Settlement" && (
              <Panel title="Final settlement" darkMode={darkMode}>
                {isHr && <SettlementPanel record={record} settlement={settlement} busy={busy} runAction={runAction} onRefresh={refreshDetails} currentUserId={user._id} onVisibilityChange={updateSettlementVisibility} />}
                {isEmployee && settlement && (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-blue-50 p-4 dark:bg-blue-950/30"><p className="text-xs text-slate-500">Net settlement (approved)</p><p className="mt-1 text-2xl font-bold">{formatCurrency(settlement.netSettlementPaise)}</p><p className="mt-1 text-xs text-slate-500">Status: {settlement.status}</p></div>
                    <div className="space-y-2">{settlement.lineItems?.map((line) => <div key={line._id} className="flex justify-between gap-3 rounded-xl border border-slate-100 p-3 text-sm dark:border-slate-700"><span>{line.description} · {line.kind}</span><span className="font-semibold">{formatCurrency(line.amountPaise)}</span></div>)}</div>
                    {!["Completed", "Disputed"].includes(settlement.status) && <form onSubmit={(event) => { event.preventDefault(); runAction("settlement/dispute", { comments: event.currentTarget.elements.comments.value }, "Settlement query submitted") }} className="space-y-2"><label className="block text-xs font-semibold text-slate-500">Raise a settlement query<textarea name="comments" required minLength={8} maxLength={2000} className={`${inputClass} mt-1 min-h-20`} /></label><button className="rounded-xl border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-700">Submit query</button></form>}
                  </div>
                )}
                {!isHr && isManager && <p className="text-sm text-slate-500">Settlement information is confidential and not available to managers.</p>}
                {!settlement && isEmployee && <p className="text-sm text-slate-500">An approved settlement has not been shared with you.</p>}
              </Panel>
            )}

            {activeSection === "Documents" && (
              <Panel title="Approved exit documents" darkMode={darkMode}>
                {isHr && <DocumentPanel record={record} documents={documents} busy={busy} runAction={runAction} onRefresh={refreshDetails} onDownload={downloadIssuedDocument} />}
                {!isHr && !documents.length && <p className="text-sm text-slate-500">No issued exit documents are available.</p>}
                {!isHr && documents.map((document) => <div key={document._id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-3 last:border-0 dark:border-slate-700"><span className="text-sm font-semibold">{document.documentType} · v{document.version}</span><button type="button" disabled={busy} onClick={() => downloadIssuedDocument(document._id, document.documentType, document.version)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"><Download size={13} />Download PDF</button></div>)}
                {record.resignationLetterFile && <div className="mt-3"><DownloadFile fileId={record.resignationLetterFile} fallback="resignation-letter" /></div>}
                {isEmployee && !record.resignationLetterFile && ["Draft", "Changes Requested", "Submitted"].includes(record.status) && <div className="mt-3"><FileUpload recordId={record._id} category="Resignation Letter" onUploaded={refreshDetails} /></div>}
              </Panel>
            )}
          </>
        )}
      </div>
    </section>
  )
}

function SettlementPanel({ record, settlement, busy, runAction, onRefresh, currentUserId, onVisibilityChange }) {
  const [rows, setRows] = useState([])
  const [saving, setSaving] = useState(false)
  const [sources, setSources] = useState(null)

  useEffect(() => {
    setRows((settlement?.lineItems || []).map((item) => ({
      id: item._id,
      description: item.description,
      kind: item.kind,
      amountPaise: item.amountPaise,
      source: item.source,
      sourceReference: item.sourceReference,
      notes: item.notes
    })))
  }, [settlement])

  async function loadSources() {
    try {
      const { data } = await api.get(`/offboarding/${record._id}/settlement/sources`)
      setSources(data)
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load pending payroll references")
    }
  }

  async function saveLines(event) {
    event.preventDefault()
    setSaving(true)
    try {
      await api.put(`/offboarding/${record._id}/settlement`, { lineItems: rows })
      toast.success("Settlement draft saved")
      await onRefresh()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save settlement")
    } finally {
      setSaving(false)
    }
  }

  function addLine() {
    setRows([...rows, { description: "", kind: "Earning", amountPaise: 0, source: "Manual", sourceReference: "", notes: "" }])
  }

  const editable = !settlement || ["Draft", "Under Verification", "Disputed"].includes(settlement.status)
  function addPayrollReference(item) {
    if (rows.some((row) => row.source === "Pending Payroll Reference" && row.sourceReference === item.month)) {
      toast.error("This payroll month is already present in the settlement draft")
      return
    }
    setRows([...rows, {
      description: `Pending payroll reference · ${item.month}`,
      kind: "Earning",
      amountPaise: item.amountPaise,
      source: "Pending Payroll Reference",
      sourceReference: item.month,
      notes: "Pending payroll reference only; the payroll record is not changed"
    }])
  }
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900"><p className="text-[11px] text-slate-500">Gross earnings</p><p className="mt-1 font-bold">{formatCurrency(settlement?.grossEarningsPaise)}</p></div>
        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900"><p className="text-[11px] text-slate-500">Deductions</p><p className="mt-1 font-bold">{formatCurrency(settlement?.totalDeductionsPaise)}</p></div>
        <div className="rounded-xl bg-blue-50 p-3 dark:bg-blue-950/30"><p className="text-[11px] text-slate-500">Net amount</p><p className="mt-1 font-bold">{formatCurrency(settlement?.netSettlementPaise)}</p></div>
      </div>
      <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/20 dark:text-amber-200">Manual, transparent settlement entries only. This module does not calculate statutory entitlements, change payroll records, or initiate payment.</p>
      {editable && <button type="button" onClick={loadSources} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700">Review pending payroll references</button>}
      {sources && <div className="rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-700"><p>Paid payroll excluded: {sources.paidPayrollExcludedCount}</p>{sources.pendingPayrollReferences.map((item) => <div key={item.month} className="mt-2 flex flex-wrap items-center justify-between gap-2"><span>{item.month} · {item.amountPaise === null ? "Amount unavailable" : formatCurrency(item.amountPaise)} · {item.alreadyReferenced ? "Already referenced in payroll" : "Pending reference only"}</span><button type="button" disabled={!editable || item.alreadyReferenced || item.amountPaise === null} onClick={() => addPayrollReference(item)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold disabled:opacity-40 dark:border-slate-700">Add reference</button></div>)}</div>}
      {editable && (
        <form onSubmit={saveLines} className="space-y-3">
          {rows.map((row, index) => (
            <div key={`${row.sourceReference}-${index}`} className="grid gap-2 rounded-xl border border-slate-100 p-3 dark:border-slate-700 sm:grid-cols-[2fr_1fr_1fr_auto]">
              <input required maxLength={160} value={row.description} onChange={(event) => setRows(rows.map((item, rowIndex) => rowIndex === index ? { ...item, description: event.target.value } : item))} placeholder="Settlement line description" className={inputClass} />
              <select value={row.kind} onChange={(event) => setRows(rows.map((item, rowIndex) => rowIndex === index ? { ...item, kind: event.target.value } : item))} className={inputClass}><option>Earning</option><option>Deduction</option></select>
              <input required type="number" min="0" step="0.01" value={(row.amountPaise / 100).toFixed(2)} onChange={(event) => setRows(rows.map((item, rowIndex) => rowIndex === index ? { ...item, amountPaise: Math.round(Number(event.target.value) * 100) } : item))} className={inputClass} />
              <button type="button" onClick={() => setRows(rows.filter((_, rowIndex) => rowIndex !== index))} aria-label="Remove line" className="rounded-lg border border-rose-200 px-3 text-rose-600">Remove</button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={addLine} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700">Add manual line</button>
            <button type="submit" disabled={saving || busy} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save settlement draft"}</button>
          </div>
        </form>
      )}
      {settlement?.status === "Draft" || settlement?.status === "Under Verification" ? <button type="button" disabled={busy || !settlement} onClick={() => runAction("settlement/submit", { comments: "Submitted for independent approval" }, "Settlement submitted")} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Submit for approval</button> : null}
      {settlement?.status === "Pending Approval" && <div className="flex flex-wrap gap-2"><button type="button" disabled={busy || String(settlement.updatedBy) === String(currentUserId)} onClick={() => {
        const approvalComments = window.prompt("Add settlement approval comments")
        if (approvalComments) runAction("settlement/approve", { comments: approvalComments }, "Settlement approved")
      }} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Approve settlement</button></div>}
      {settlement?.status === "Approved" && <button type="button" disabled={busy} onClick={() => {
        const reference = window.prompt("Enter the external payment reference. This action does not make a payment.")
        if (reference) runAction("settlement/payment-record", { reference, confirm: true, notes: "Payment recorded by authorized HR" }, "External payment reference recorded")
      }} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Record external payment</button>}
      {settlement?.status === "Payment Recorded" && <button type="button" disabled={busy} onClick={() => {
        if (window.confirm("Confirm that the external payment has been reconciled and the settlement can be completed?")) runAction("settlement/complete", { confirm: true }, "Settlement completed")
      }} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">Complete settlement</button>}
      {["Approved", "Payment Recorded", "Completed"].includes(settlement?.status) && <button type="button" onClick={() => onVisibilityChange(settlement.employeeVisible)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700">{settlement.employeeVisible ? "Withdraw employee access" : "Share with employee"}</button>}
      {settlement?.status === "Disputed" && <form onSubmit={(event) => { event.preventDefault(); runAction("settlement/dispute/resolve", { resolution: event.currentTarget.elements.resolution.value }, "Settlement query resolved") }} className="space-y-2"><textarea required minLength={8} maxLength={2000} name="resolution" placeholder="Resolution details" className={`${inputClass} min-h-16`} /><button className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">Resolve query</button></form>}
      <p className="text-xs text-slate-500">Status: {settlement?.status || "Draft not started"}. All amounts are stored as integer paise.</p>
    </div>
  )
}

function DocumentPanel({ record, documents, busy, runAction, onRefresh, onDownload }) {
  const [documentType, setDocumentType] = useState("Experience Letter")
  const [previewSnapshot, setPreviewSnapshot] = useState(null)

  async function createDraft() {
    try {
      const { data } = await api.post(`/offboarding/${record._id}/documents`, { documentType })
      setPreviewSnapshot(data.document.contentSnapshot)
      toast.success("Exit document draft created")
      await onRefresh()
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to create document draft")
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <select value={documentType} onChange={(event) => setDocumentType(event.target.value)} className={`${inputClass} w-auto`}>{["Experience Letter", "Relieving Letter", "Service Certificate", "Settlement Statement"].map((type) => <option key={type}>{type}</option>)}</select>
        <button type="button" onClick={createDraft} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Create document draft</button>
      </div>
      {previewSnapshot && <div className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900"><p className="font-bold">Draft preview · not issued</p><pre className="mt-2 whitespace-pre-wrap font-sans">{JSON.stringify(previewSnapshot, null, 2)}</pre></div>}
      {documents.map((document) => (
        <div key={document._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-700">
          <div><p className="text-sm font-semibold">{document.documentType} · v{document.version}</p><p className="mt-1 text-xs text-slate-500">{document.status} · {formatDate(document.issuedAt || document.approvedAt || document.createdAt)}</p></div>
          <div className="flex flex-wrap gap-2">
            {document.status === "Draft" && <button type="button" onClick={() => runAction(`documents/${document._id}/approve`, {}, "Document approved")} className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700">Approve</button>}
            {document.status === "Approved" && <button type="button" onClick={() => {
              if (window.confirm(`Issue ${document.documentType} version ${document.version}? No email will be sent.`)) runAction(`documents/${document._id}/issue`, { confirm: true }, "Exit document issued")
            }} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">Issue document</button>}
            {document.status === "Issued" && <button type="button" disabled={busy} onClick={() => onDownload(document._id, document.documentType, document.version)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"><Download size={13} />Download PDF</button>}
          </div>
        </div>
      ))}
      {!documents.length && <p className="text-sm text-slate-500">No approved exit documents yet. Documents require a two-person approval and explicit issuance.</p>}
    </div>
  )
}

export default OffboardingCaseDetail
