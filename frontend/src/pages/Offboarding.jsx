import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  FileCheck2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  UsersRound
} from "lucide-react"
import toast from "react-hot-toast"

import api from "../services/api"
import {
  createOffboarding,
  getMyOffboarding,
  getOffboardingConfiguration,
  getOffboardingDashboard,
  getOffboardingOptions,
  getOffboardingRecords
} from "../services/offboardingService"

const OffboardingCharts = lazy(() => import("../components/offboarding/OffboardingCharts"))
const OffboardingCaseDetail = lazy(() => import("../components/offboarding/OffboardingCaseDetail"))

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
const cardClass = "rounded-2xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-[#111f35]"

const employeeTabs = ["My Exit"]
const managerTabs = ["Overview", "Team Exits", "Interviews", "Reports"]
const hrTabs = ["Overview", "Exit Requests", "Interviews", "Reports", "Alumni", "Configuration"]

function StatCard({ title, value, note, icon: Icon, darkMode }) {
  return (
    <article className={`rounded-2xl border p-4 shadow-sm ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight">{value ?? "—"}</p>
          <p className="mt-1 text-[11px] text-slate-400">{note}</p>
        </div>
        <span className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300"><Icon size={18} /></span>
      </div>
    </article>
  )
}

function LoadingPanel({ darkMode }) {
  return (
    <div role="status" aria-label="Loading offboarding" className="grid gap-4 md:grid-cols-2">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className={`h-28 animate-pulse rounded-2xl ${darkMode ? "bg-slate-800" : "bg-slate-100"}`} />
      ))}
    </div>
  )
}

function EmptyState({ title, message, action, onAction, darkMode }) {
  return (
    <div className={`rounded-2xl border border-dashed px-5 py-14 text-center ${darkMode ? "border-slate-700" : "border-slate-300"}`}>
      <LogOut className="mx-auto text-slate-300 dark:text-slate-600" size={30} />
      <h3 className="mt-3 text-sm font-bold">{title}</h3>
      <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500">{message}</p>
      {action && <button type="button" onClick={onAction} className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">{action}</button>}
    </div>
  )
}

function NewExitForm({ user, onClose, onCreated }) {
  const [employees, setEmployees] = useState([])
  const [loadingEmployees, setLoadingEmployees] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    employeeId: "",
    exitType: user.role === "Employee" ? "Voluntary Resignation" : "Voluntary Resignation",
    reason: "Prefer Not to Disclose",
    resignationDate: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()),
    remarks: "",
    handoverInformation: "",
    earlyReleaseRequest: false,
    earlyReleaseReason: ""
  })

  useEffect(() => {
    if (user.role === "Employee") return
    let active = true
    setLoadingEmployees(true)
    api.get("/employees", { params: { page: 1, limit: 100, status: "Active" } })
      .then(({ data }) => {
        if (active) setEmployees(data.employees || [])
      })
      .catch((error) => toast.error(error.response?.data?.message || "Unable to load active employees"))
      .finally(() => {
        if (active) setLoadingEmployees(false)
      })
    return () => { active = false }
  }, [user.role])

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form }
      if (user.role === "Employee") delete payload.employeeId
      const result = await createOffboarding(payload)
      const record = result.record
      try {
        const { data } = await api.post(`/offboarding/${record._id}/submit`, {
          earlyReleaseRequest: form.earlyReleaseRequest
        })
        toast.success("Offboarding request submitted")
        onCreated(data.record || record)
      } catch (error) {
        toast.error(error.response?.data?.message || "Draft saved. Submission requires HR policy configuration.")
        onCreated(record)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to create the offboarding request")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className={`${cardClass} p-5`}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Employee exit</p>
          <h2 className="mt-1 text-lg font-bold">Start an offboarding request</h2>
          <p className="mt-1 text-sm text-slate-500">The request is saved as a draft first. Submission uses the active, HR-configured notice policy.</p>
        </div>
        {onClose && <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">Cancel</button>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {user.role !== "Employee" && (
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Employee
            <select required value={form.employeeId} onChange={(event) => setForm({ ...form, employeeId: event.target.value })} className={`${inputClass} mt-1`}>
              <option value="">{loadingEmployees ? "Loading employees..." : "Select active employee"}</option>
              {employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId} · {employee.department}</option>)}
            </select>
          </label>
        )}
        {user.role !== "Employee" && (
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Exit type
            <select value={form.exitType} onChange={(event) => setForm({ ...form, exitType: event.target.value })} className={`${inputClass} mt-1`}>
              {["Voluntary Resignation", "Retirement", "Contract Completion", "Internship Completion", "Mutual Separation", "Other Authorized Separation"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        )}
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Resignation date
          <input required type="date" max={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())} value={form.resignationDate} onChange={(event) => setForm({ ...form, resignationDate: event.target.value })} className={`${inputClass} mt-1`} />
        </label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Reason
          <select value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} className={`${inputClass} mt-1`}>
            {["Career Growth", "Higher Education", "Personal Reasons", "Relocation", "Compensation", "Work-Life Balance", "Other", "Prefer Not to Disclose"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={form.earlyReleaseRequest} onChange={(event) => setForm({ ...form, earlyReleaseRequest: event.target.checked })} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
          Request early release for HR review
        </label>
        {form.earlyReleaseRequest && <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Early release reason<textarea required minLength={8} maxLength={1000} value={form.earlyReleaseReason} onChange={(event) => setForm({ ...form, earlyReleaseReason: event.target.value })} className={`${inputClass} mt-1 min-h-16`} /></label>}
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">
          Remarks
          <textarea maxLength={2000} value={form.remarks} onChange={(event) => setForm({ ...form, remarks: event.target.value })} className={`${inputClass} mt-1 min-h-20`} />
        </label>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">
          Handover information
          <textarea maxLength={5000} value={form.handoverInformation} onChange={(event) => setForm({ ...form, handoverInformation: event.target.value })} className={`${inputClass} mt-1 min-h-20`} />
        </label>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-xs text-slate-500">No notice duration or legal entitlement is assumed. HR configuration determines the proposed last working date.</p>
        <button type="submit" disabled={saving || loadingEmployees} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save and submit"}</button>
      </div>
    </form>
  )
}

function ConfigurationPanel({ configuration, defaultTemplates, options, onSaved }) {
  const [noticeRules, setNoticeRules] = useState(configuration?.noticeRules || [])
  const [clearanceTemplates, setClearanceTemplates] = useState(configuration?.clearanceTemplates || [])
  const [exitInterviewQuestions, setExitInterviewQuestions] = useState(configuration?.exitInterviewQuestions || [])
  const [ruleForm, setRuleForm] = useState({
    department: "",
    employmentType: "",
    probation: "",
    noticeDays: "",
    calendarType: "Calendar Days",
    countStartDate: true,
    nonWorkingWeekdays: [0, 6],
    holidayDates: ""
  })
  const [question, setQuestion] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setNoticeRules(configuration?.noticeRules || [])
    setClearanceTemplates(configuration?.clearanceTemplates || [])
    setExitInterviewQuestions(configuration?.exitInterviewQuestions || [])
  }, [configuration])

  function addNoticeRule(event) {
    event.preventDefault()
    const noticeDays = Number(ruleForm.noticeDays)
    if (!Number.isInteger(noticeDays) || noticeDays < 1 || noticeDays > 730) {
      toast.error("Notice period must be between 1 and 730 days")
      return
    }
    const holidays = ruleForm.holidayDates.split(",").map((date) => date.trim()).filter(Boolean)
    if (holidays.some((date) => !/^\d{4}-\d{2}-\d{2}$/.test(date))) {
      toast.error("Holiday dates must use YYYY-MM-DD format")
      return
    }
    setNoticeRules([...noticeRules, {
      department: ruleForm.department,
      employmentType: ruleForm.employmentType,
      probation: ruleForm.probation === "" ? null : ruleForm.probation === "true",
      noticeDays,
      calendarType: ruleForm.calendarType,
      countStartDate: ruleForm.countStartDate,
      nonWorkingWeekdays: ruleForm.calendarType === "Working Days" ? ruleForm.nonWorkingWeekdays : [],
      holidayDates: holidays,
      active: true
    }])
    setRuleForm({ ...ruleForm, noticeDays: "", holidayDates: "" })
  }

  async function save() {
    setSaving(true)
    try {
      const { data } = await api.put("/offboarding/configuration", {
        noticeRules,
        clearanceTemplates,
        exitInterviewQuestions,
        documentRetentionYears: configuration?.documentRetentionYears || undefined
      })
      toast.success("Offboarding configuration saved")
      onSaved(data.configuration)
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save offboarding configuration")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <section className={`${cardClass} p-5`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold">Notice policies</h2>
            <p className="mt-1 text-sm text-slate-500">Configure department, employment type, probation, calendar, weekends and holiday assumptions explicitly.</p>
          </div>
          <Settings2 className="text-blue-600" size={20} />
        </div>
        <form onSubmit={addNoticeRule} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <select value={ruleForm.department} onChange={(event) => setRuleForm({ ...ruleForm, department: event.target.value })} className={inputClass}>
            <option value="">All departments</option>
            {(options?.departments || []).map((department) => <option key={department._id} value={department.name}>{department.name}</option>)}
          </select>
          <select value={ruleForm.employmentType} onChange={(event) => setRuleForm({ ...ruleForm, employmentType: event.target.value })} className={inputClass}>
            <option value="">All employment types</option>
            {["Full Time", "Part Time", "Intern", "Contract"].map((type) => <option key={type}>{type}</option>)}
          </select>
          <select value={ruleForm.probation} onChange={(event) => setRuleForm({ ...ruleForm, probation: event.target.value })} className={inputClass}>
            <option value="">Probation: all</option><option value="true">On probation</option><option value="false">Not on probation</option>
          </select>
          <input required min="1" max="730" type="number" placeholder="Notice days" value={ruleForm.noticeDays} onChange={(event) => setRuleForm({ ...ruleForm, noticeDays: event.target.value })} className={inputClass} />
          <select value={ruleForm.calendarType} onChange={(event) => setRuleForm({ ...ruleForm, calendarType: event.target.value })} className={inputClass}>
            <option>Calendar Days</option><option>Working Days</option>
          </select>
          <select value={String(ruleForm.countStartDate)} onChange={(event) => setRuleForm({ ...ruleForm, countStartDate: event.target.value === "true" })} className={inputClass}>
            <option value="true">Count resignation date</option><option value="false">Start the following day</option>
          </select>
          {ruleForm.calendarType === "Working Days" && (
            <label className="text-xs text-slate-500">
              Non-working weekdays (0 Sunday – 6 Saturday)
              <input value={ruleForm.nonWorkingWeekdays.join(",")} onChange={(event) => {
                const values = event.target.value.split(",").map((item) => Number(item.trim())).filter((item) => Number.isInteger(item) && item >= 0 && item <= 6)
                setRuleForm({ ...ruleForm, nonWorkingWeekdays: values })
              }} className={`${inputClass} mt-1`} />
            </label>
          )}
          <input placeholder="Holiday dates, comma separated (YYYY-MM-DD)" value={ruleForm.holidayDates} onChange={(event) => setRuleForm({ ...ruleForm, holidayDates: event.target.value })} className={inputClass} />
          <button type="submit" className="rounded-xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 dark:border-blue-900 dark:text-blue-300">Add notice rule</button>
        </form>
        <div className="mt-4 space-y-2">
          {noticeRules.length ? noticeRules.map((rule, index) => (
            <div key={rule._id || `${rule.department}-${rule.employmentType}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900">
              <span>{rule.department || "All departments"} · {rule.employmentType || "All types"} · {rule.probation === null ? "All probation states" : rule.probation ? "On probation" : "Not on probation"}</span>
              <span className="font-semibold">{rule.noticeDays} {rule.calendarType.toLowerCase()} · {rule.active === false ? "Inactive" : "Active"}</span>
              <button type="button" onClick={() => setNoticeRules(noticeRules.filter((_, itemIndex) => itemIndex !== index))} className="text-rose-600">Remove</button>
            </div>
          )) : <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">No notice rules are configured. Employees can save drafts but cannot submit until a rule is added.</p>}
        </div>
      </section>

      <section className={`${cardClass} p-5`}>
        <h2 className="text-base font-bold">Clearance checklist</h2>
        <p className="mt-1 text-sm text-slate-500">The default checklist is available when no custom templates are configured.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(clearanceTemplates.length ? clearanceTemplates : defaultTemplates || []).map((item, index) => (
            <span key={item._id || `${item.name}-${index}`} className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">{item.department} · {item.name}</span>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">Clearance categories can be configured through the API. No department-specific checklist is assumed from this display.</p>
      </section>

      <section className={`${cardClass} p-5`}>
        <h2 className="text-base font-bold">Exit interview questions</h2>
        <form onSubmit={(event) => {
          event.preventDefault()
          const value = question.trim()
          if (!value) return
          setExitInterviewQuestions([...exitInterviewQuestions, { question: value, category: "General", required: false, active: true }])
          setQuestion("")
        }} className="mt-3 flex flex-wrap gap-2">
          <input value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={500} placeholder="Add an optional exit interview question" className={`${inputClass} min-w-64 flex-1`} />
          <button type="submit" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700">Add question</button>
        </form>
        <ul className="mt-3 space-y-2">
          {exitInterviewQuestions.map((item, index) => (
            <li key={item._id || `question-${index}`} className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-900">
              <span>{item.question}</span><button type="button" onClick={() => setExitInterviewQuestions(exitInterviewQuestions.filter((_, itemIndex) => itemIndex !== index))} className="shrink-0 text-rose-600">Remove</button>
            </li>
          ))}
          {!exitInterviewQuestions.length && <li className="text-sm text-slate-500">No questions configured.</li>}
        </ul>
      </section>
      <div className="flex justify-end">
        <button type="button" onClick={save} disabled={saving} className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save configuration"}</button>
      </div>
    </div>
  )
}

function AlumniPanel({ onSelect, darkMode }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const [rehireChoices, setRehireChoices] = useState({})
  const [savingId, setSavingId] = useState("")

  useEffect(() => {
    let active = true
    setLoading(true)
    api.get("/offboarding/alumni", { params: { page, limit: 10, search } })
      .then(({ data }) => {
        if (!active) return
        setRecords(data.records || [])
        setPagination(data.pagination)
      })
      .catch((error) => toast.error(error.response?.data?.message || "Unable to load alumni records"))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page, search])

  async function saveRehireEligibility(record) {
    const choice = rehireChoices[record._id] ??
      (typeof record.alumni?.eligibleForRehire === "boolean" ? String(record.alumni.eligibleForRehire) : "")
    if (!["true", "false"].includes(choice)) {
      toast.error("Choose an eligibility decision first")
      return
    }
    const privateNotes = window.prompt("Optional private HR notes for this rehire decision (max 2000 characters)", "")
    if (privateNotes === null) return
    if (privateNotes.length > 2000 || !window.confirm(`Confirm marking this alumnus ${choice === "true" ? "eligible" : "not eligible"} for rehire?`)) return
    setSavingId(record._id)
    try {
      await api.patch(`/offboarding/${record._id}/rehire-eligibility`, {
        eligibleForRehire: choice === "true",
        privateNotes
      })
      setRecords((current) => current.map((item) => item._id === record._id
        ? { ...item, alumni: { ...item.alumni, eligibleForRehire: choice === "true" } }
        : item))
      toast.success("Rehire eligibility updated")
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update rehire eligibility")
    } finally {
      setSavingId("")
    }
  }

  return (
    <section className={`${cardClass} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 dark:border-slate-700">
        <div><h2 className="font-bold">Alumni directory</h2><p className="mt-1 text-xs text-slate-500">Completed employee exits only</p></div>
        <label className="relative w-full sm:w-72"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search alumni" className={`${inputClass} pl-9`} /></label>
      </div>
      {loading ? <div className="p-8 text-sm text-slate-500">Loading alumni...</div> : !records.length ? <EmptyState title="No completed exits" message="Completed offboarding records will appear here." darkMode={darkMode} /> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900"><tr><th className="p-3">Employee</th><th className="p-3">Department</th><th className="p-3">Exit date</th><th className="p-3">Rehire eligibility</th><th className="p-3" /></tr></thead>
            <tbody>{records.map((record) => <tr key={record._id} className="border-t border-slate-100 dark:border-slate-700"><td className="p-3 font-semibold">{record.employeeSnapshot?.name}<span className="ml-2 text-xs text-slate-400">{record.employeeSnapshot?.employeeId}</span></td><td className="p-3">{record.employeeSnapshot?.department || "—"}</td><td className="p-3">{record.confirmedExitDate || "—"}</td><td className="p-3"><div className="flex flex-wrap items-center gap-2"><select aria-label={`Rehire eligibility for ${record.employeeSnapshot?.name}`} value={rehireChoices[record._id] ?? (typeof record.alumni?.eligibleForRehire === "boolean" ? String(record.alumni.eligibleForRehire) : "")} onChange={(event) => setRehireChoices({ ...rehireChoices, [record._id]: event.target.value })} className={`${inputClass} min-w-32`}><option value="">Not decided</option><option value="true">Eligible</option><option value="false">Not eligible</option></select><button type="button" disabled={savingId === record._id || !(rehireChoices[record._id] ?? (typeof record.alumni?.eligibleForRehire === "boolean" ? String(record.alumni.eligibleForRehire) : ""))} onClick={() => saveRehireEligibility(record)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40 dark:border-slate-700">{savingId === record._id ? "Saving..." : "Save"}</button></div></td><td className="p-3 text-right"><button type="button" onClick={() => onSelect(record._id)} className="text-blue-600">Open record</button></td></tr>)}</tbody>
          </table>
        </div>
      )}
      {pagination?.totalPages > 1 && <div className="flex justify-end gap-2 p-3"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40">Previous</button><span className="px-2 py-1.5 text-xs text-slate-500">{page} / {pagination.totalPages}</span><button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40">Next</button></div>}
    </section>
  )
}

function InterviewCalendar({ onSelect }) {
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/offboarding/interviews/upcoming")
      setInterviews(data.interviews || [])
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load upcoming interviews")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <section className={`${cardClass} p-5`}>
      <div className="flex items-center justify-between gap-3"><div><h2 className="font-bold">Upcoming exit interviews</h2><p className="mt-1 text-xs text-slate-500">Asia/Kolkata · includes interviewer conflict-checked meetings</p></div><button type="button" onClick={load} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700">Refresh</button></div>
      {loading ? <p className="mt-5 text-sm text-slate-500">Loading interview calendar...</p> : !interviews.length ? <EmptyState title="No upcoming interviews" message="Scheduled exit interviews will appear here." darkMode={false} /> : (
        <div className="mt-4 space-y-3">
          {interviews.map((interview) => (
            <article key={interview._id} className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="text-sm font-bold">{interview.employee?.name || "Employee"} · {interview.status}</p><p className="mt-1 text-xs text-slate-500">{interview.employee?.department || "—"} · {interview.interviewer?.name ? `Interviewer: ${interview.interviewer.name}` : "Interviewer not set"}</p><p className="mt-2 text-sm font-semibold text-blue-700 dark:text-blue-300">{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(interview.scheduledAt))} · {interview.durationMinutes} min</p>{interview.location && <p className="mt-1 text-xs text-slate-500">{interview.location}</p>}</div>
              <div className="flex flex-wrap gap-2">{interview.meetingLink && <a href={interview.meetingLink} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-blue-700 dark:border-slate-700 dark:text-blue-300">Open meeting</a>}<button type="button" onClick={() => onSelect(interview.offboarding)} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">Open exit case</button></div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function ReportsPanel({ darkMode }) {
  const [report, setReport] = useState(null)
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get("/offboarding/reports", {
        params: { page, limit: 25, from: from || undefined, to: to || undefined }
      })
      setReport(data)
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to generate offboarding report")
    } finally {
      setLoading(false)
    }
  }, [from, page, to])

  useEffect(() => { load() }, [load])

  function exportCsv() {
    const records = report?.records || []
    if (!records.length) {
      toast.error("There are no records on this report page to export")
      return
    }
    const columns = [
      ["Employee", (item) => item.employeeSnapshot?.name],
      ["Employee ID", (item) => item.employeeSnapshot?.employeeId],
      ["Department", (item) => item.employeeSnapshot?.department],
      ["Exit type", (item) => item.exitType],
      ["Status", (item) => item.status],
      ["Resignation date", (item) => item.resignationDate],
      ["Proposed last working date", (item) => item.notice?.proposedLastWorkingDate],
      ["Confirmed last working date", (item) => item.confirmedExitDate || item.notice?.confirmedLastWorkingDate]
    ]
    const escape = (value) => `"${String(value ?? "").replaceAll("\"", "\"\"")}"`
    const csv = [
      columns.map(([label]) => escape(label)).join(","),
      ...records.map((item) => columns.map(([, value]) => escape(value(item))).join(","))
    ].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const anchor = window.document.createElement("a")
    anchor.href = url
    anchor.download = `vividnex-offboarding-report-page-${page}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className={`${cardClass} overflow-hidden`}>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 p-4 dark:border-slate-700">
        <div><h2 className="font-bold">Offboarding reports</h2><p className="mt-1 text-xs text-slate-500">Approved role-scoped case summaries. Confidential settlement and interview content is excluded.</p></div>
        <div className="flex flex-wrap gap-2"><label className="text-[11px] text-slate-500">From<input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1) }} className={`${inputClass} mt-1`} /></label><label className="text-[11px] text-slate-500">To<input type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1) }} className={`${inputClass} mt-1`} /></label><button type="button" onClick={exportCsv} className="self-end rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Export page CSV</button></div>
      </div>
      {loading ? <p className="p-6 text-sm text-slate-500">Preparing report...</p> : (
        <>
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {(report?.summaries?.byStatus || []).map((item) => <div key={item.status} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900"><p className="text-xs text-slate-500">{item.status}</p><p className="mt-1 text-lg font-bold">{item.count}</p></div>)}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900"><tr><th className="p-3">Employee</th><th className="p-3">Department</th><th className="p-3">Exit type</th><th className="p-3">Status</th><th className="p-3">Resignation date</th><th className="p-3">Last working day</th></tr></thead><tbody>{report?.records?.map((record) => <tr key={record._id} className="border-t border-slate-100 dark:border-slate-700"><td className="p-3 font-semibold">{record.employeeSnapshot?.name}<span className="ml-2 text-xs text-slate-400">{record.employeeSnapshot?.employeeId}</span></td><td className="p-3">{record.employeeSnapshot?.department || "—"}</td><td className="p-3">{record.exitType}</td><td className="p-3">{record.status}</td><td className="p-3">{record.resignationDate}</td><td className="p-3">{record.confirmedExitDate || record.notice?.confirmedLastWorkingDate || "—"}</td></tr>)}</tbody></table>
          </div>
          {!report?.records?.length && <EmptyState title="No report records" message="No records match this report period." darkMode={darkMode} />}
          {report?.pagination?.totalPages > 1 && <div className="flex justify-end gap-2 p-3"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40">Previous</button><span className="px-2 py-1.5 text-xs text-slate-500">{page} / {report.pagination.totalPages}</span><button type="button" disabled={page >= report.pagination.totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40">Next</button></div>}
        </>
      )}
    </section>
  )
}

export default function Offboarding({ user, darkMode }) {
  const employeeView = user?.role === "Employee"
  const managerView = user?.role === "Manager"
  const isHr = ["Admin", "HR"].includes(user?.role)
  const tabs = employeeView ? employeeTabs : managerView ? managerTabs : hrTabs
  const [activeTab, setActiveTab] = useState(employeeView ? "My Exit" : "Overview")
  const [dashboard, setDashboard] = useState(null)
  const [records, setRecords] = useState([])
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [configuration, setConfiguration] = useState(null)
  const [defaultTemplates, setDefaultTemplates] = useState([])
  const [options, setOptions] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showNewForm, setShowNewForm] = useState(false)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState(null)
  const selectedRecordRef = useRef(null)

  useEffect(() => {
    selectedRecordRef.current = selectedRecord
  }, [selectedRecord])

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true)
    else setLoading(true)
    try {
      const [dashboardResult, recordsResult] = await Promise.all([
        getOffboardingDashboard(),
        employeeView
          ? getMyOffboarding().then((result) => ({ records: result.record ? [result.record] : [], pagination: null }))
          : getOffboardingRecords({ page, limit: 10, search, status: statusFilter || undefined })
      ])
      setDashboard(dashboardResult)
      setRecords(recordsResult.records || [])
      setPagination(recordsResult.pagination || null)
      if (selectedRecordRef.current) {
        const current = (recordsResult.records || []).find((item) => item._id === selectedRecordRef.current._id)
        if (current) setSelectedRecord(current)
        else if (employeeView && recordsResult.records?.[0]) setSelectedRecord(recordsResult.records[0])
        else setSelectedRecord(null)
      } else if (employeeView && recordsResult.records?.[0]) {
        setSelectedRecord(recordsResult.records[0])
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load offboarding data")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [employeeView, page, search, statusFilter])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!isHr) return
    let active = true
    Promise.all([getOffboardingConfiguration(), getOffboardingOptions()])
      .then(([configData, optionsData]) => {
        if (!active) return
        setConfiguration(configData.configuration)
        setDefaultTemplates(configData.defaultClearanceTemplates || [])
        setOptions(optionsData)
      })
      .catch((error) => toast.error(error.response?.data?.message || "Unable to load offboarding configuration"))
    return () => { active = false }
  }, [isHr])

  const metrics = dashboard?.metrics
  const overviewCards = useMemo(() => [
    { title: "Active exit cases", value: metrics?.activeCases, note: "Current open requests", icon: UsersRound },
    { title: "Pending approvals", value: metrics?.pendingApprovals, note: "Manager or HR action", icon: Clock3 },
    { title: "Upcoming departures", value: metrics?.upcomingExits, note: "Confirmed in 30 days", icon: CalendarClock },
    { title: "Open clearances", value: metrics?.outstandingClearances, note: "Required items not cleared", icon: FileCheck2 },
    ...(isHr ? [{ title: "Settlement review", value: metrics?.settlementsAwaitingReview, note: "Confidential HR queue", icon: CheckCircle2 }] : [])
  ], [isHr, metrics])

  function onRecordCreated(record) {
    setShowNewForm(false)
    setSelectedRecord(record)
    setActiveTab(employeeView ? "My Exit" : "Exit Requests")
    load(true)
  }

  async function handleSelectRecord(id) {
    const record = records.find((item) => item._id === id)
    if (record) {
      setSelectedRecord(record)
      return
    }
    try {
      const { record: loadedRecord } = await api.get(`/offboarding/${id}`).then(({ data }) => data)
      setSelectedRecord(loadedRecord)
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to open offboarding record")
    }
  }

  const sectionClass = `rounded-2xl border ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`

  if (loading) return <LoadingPanel darkMode={darkMode} />

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl bg-[#0B1B36] px-5 py-6 text-white sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">{employeeView ? "Employee self-service" : "People operations"}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Employee Offboarding</h1>
          <p className="mt-1 max-w-2xl text-sm text-blue-100/80">A transparent, approved exit workflow for notice, handover, clearances and final settlement.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => load(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-3 py-2 text-sm font-semibold hover:bg-white/10 disabled:opacity-50"><RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /> Refresh</button>
          {employeeView && !selectedRecord && <button type="button" onClick={() => setShowNewForm(true)} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-500"><Plus size={16} /> Start request</button>}
          {isHr && <button type="button" onClick={() => setShowNewForm(true)} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-500"><Plus size={16} /> New exit request</button>}
        </div>
      </header>

      <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2 dark:border-slate-700" aria-label="Offboarding sections">
        {tabs.map((tab) => (
          <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition ${activeTab === tab ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}>{tab}</button>
        ))}
      </nav>

      {employeeView && (
        <section className="space-y-5">
          {!selectedRecord || showNewForm ? (
            <NewExitForm user={user} onClose={selectedRecord ? () => setShowNewForm(false) : undefined} onCreated={onRecordCreated} />
          ) : (
            <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading exit details...</div>}>
              <OffboardingCaseDetail
                record={selectedRecord}
                user={user}
                darkMode={darkMode}
                options={options}
                onRefresh={() => load(true)}
                onClose={null}
              />
            </Suspense>
          )}
        </section>
      )}

      {!employeeView && activeTab === "Overview" && (
        <section className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5">
            {overviewCards.map((card) => <StatCard key={card.title} {...card} darkMode={darkMode} />)}
          </div>
          <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />}>
            <OffboardingCharts charts={dashboard?.charts} darkMode={darkMode} />
          </Suspense>
          <section className={`${cardClass} p-5`}>
            <div className="flex items-center justify-between gap-3">
              <div><h2 className="font-bold">Upcoming departures</h2><p className="mt-1 text-xs text-slate-500">Confirmed exit dates and approved case status only</p></div>
              <button type="button" onClick={() => setActiveTab(managerView ? "Team Exits" : "Exit Requests")} className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600">View cases <ArrowUpRight size={15} /></button>
            </div>
            {records.filter((record) => record.notice?.confirmedLastWorkingDate && record.active).slice(0, 5).map((record) => (
              <button key={record._id} type="button" onClick={() => handleSelectRecord(record._id)} className="mt-3 flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-left hover:border-blue-200 dark:border-slate-700">
                <span><span className="block text-sm font-semibold">{record.employeeSnapshot?.name}</span><span className="text-xs text-slate-500">{record.employeeSnapshot?.department} · {record.status}</span></span>
                <span className="text-sm font-semibold text-blue-600">{record.notice.confirmedLastWorkingDate}</span>
              </button>
            ))}
            {!records.some((record) => record.notice?.confirmedLastWorkingDate && record.active) && <p className="mt-5 text-sm text-slate-500">No confirmed upcoming departures in the current results.</p>}
          </section>
        </section>
      )}

      {!employeeView && activeTab === "Interviews" && <InterviewCalendar onSelect={handleSelectRecord} />}

      {!employeeView && activeTab === "Reports" && <ReportsPanel darkMode={darkMode} />}

      {!employeeView && ["Exit Requests", "Team Exits"].includes(activeTab) && (
        <section className={`${sectionClass} overflow-hidden`}>
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="font-bold">{managerView ? "Assigned team exits" : "Exit requests"}</h2><p className="mt-1 text-xs text-slate-500">Search, filter and open an authorized case</p></div>
            <div className="flex flex-wrap gap-2">
              <label className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search employee" className={`${inputClass} w-full pl-9 sm:w-56`} /></label>
              <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }} className={`${inputClass} w-auto`}><option value="">All statuses</option>{["Draft", "Submitted", "HR Review", "Notice Period", "Clearance In Progress", "Settlement Review", "Exit Ready", "Completed", "Changes Requested", "Withdrawal Requested", "Early Release Requested"].map((status) => <option key={status}>{status}</option>)}</select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900"><tr><th className="p-3">Employee</th><th className="p-3">Department</th><th className="p-3">Exit type</th><th className="p-3">Status</th><th className="p-3">Last working day</th><th className="p-3" /></tr></thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record._id} className="border-t border-slate-100 dark:border-slate-700">
                    <td className="p-3"><span className="font-semibold">{record.employeeSnapshot?.name}</span><span className="ml-2 text-xs text-slate-400">{record.employeeSnapshot?.employeeId}</span></td>
                    <td className="p-3">{record.employeeSnapshot?.department || "—"}</td>
                    <td className="p-3">{record.exitType}</td>
                    <td className="p-3"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">{record.status}</span></td>
                    <td className="p-3">{record.notice?.confirmedLastWorkingDate || record.notice?.proposedLastWorkingDate || "Pending approval"}</td>
                    <td className="p-3 text-right"><button type="button" onClick={() => handleSelectRecord(record._id)} className="font-semibold text-blue-600">Open</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!records.length && <EmptyState title="No exit cases found" message="Try a different search or status filter, or start a new authorized request." darkMode={darkMode} action={isHr ? "Start a request" : undefined} onAction={() => setShowNewForm(true)} />}
          {pagination?.totalPages > 1 && <div className="flex justify-end gap-2 p-3"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40">Previous</button><span className="px-2 py-1.5 text-xs text-slate-500">{page} / {pagination.totalPages}</span><button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40">Next</button></div>}
        </section>
      )}

      {!employeeView && isHr && activeTab === "Alumni" && <AlumniPanel darkMode={darkMode} onSelect={handleSelectRecord} />}

      {!employeeView && isHr && activeTab === "Configuration" && configuration && (
        <ConfigurationPanel configuration={configuration} defaultTemplates={defaultTemplates} options={options} onSaved={setConfiguration} />
      )}

      {showNewForm && !employeeView && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/60 p-3 sm:p-6">
          <div className="mx-auto mt-4 max-w-4xl">
            <NewExitForm user={user} onClose={() => setShowNewForm(false)} onCreated={onRecordCreated} />
          </div>
        </div>
      )}

      {!employeeView && selectedRecord && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/60 p-3 sm:p-6">
          <div className="mx-auto max-w-6xl py-2">
            <Suspense fallback={<div className="rounded-2xl bg-white p-8 text-sm text-slate-500">Loading exit details...</div>}>
              <OffboardingCaseDetail
                record={selectedRecord}
                user={user}
                darkMode={darkMode}
                options={options}
                onRefresh={() => load(true)}
                onClose={() => setSelectedRecord(null)}
              />
            </Suspense>
          </div>
        </div>
      )}

      {!employeeView && isHr && showNewForm && !records.length && <span className="sr-only">New request dialog open</span>}
    </div>
  )
}
