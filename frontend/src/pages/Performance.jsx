import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react"
import {
  Activity,
  BarChart3,
  CalendarClock,
  Check,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileText,
  Flag,
  HeartHandshake,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  X
} from "lucide-react"
import toast from "react-hot-toast"
import api from "../services/api"
import downloadPerformanceReport from "../utils/downloadPerformanceReport"

const PerformanceCharts = lazy(() => import("../components/performance/PerformanceCharts"))

const tabs = [
  ["Overview", BarChart3],
  ["Goals & OKRs", Target],
  ["Reviews", ClipboardCheck],
  ["Check-ins", CalendarClock],
  ["Skills", Sparkles],
  ["Talent", Users],
  ["Appraisals", FileText],
  ["Reports", Activity]
]

const panelClass = "rounded-2xl border p-5 shadow-sm"
const lightPanel = "border-slate-100 bg-white"
const darkPanel = "border-slate-700 bg-[#152238]"
const lightInput = "border-slate-200 bg-white text-slate-700 placeholder:text-slate-400"
const darkInput = "border-slate-600 bg-slate-800 text-slate-100 placeholder:text-slate-400"
const fieldClass = "w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-blue-500"
const primaryButton = "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
const secondaryButton = (darkMode) => `inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition disabled:opacity-50 ${
  darkMode
    ? "border-slate-600 text-slate-200 hover:border-blue-400 hover:text-blue-300"
    : "border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-700"
}`

function dateOnly(value) {
  return value ? new Date(value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric"
  }) : "—"
}

function dateTime(value) {
  return value ? new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value)) : "—"
}

function fromIndiaInput(value) {
  if (!value) return null
  const [date, time] = value.split("T")
  return new Date(`${date}T${time}:00+05:30`).toISOString()
}

function toIndiaInput(value) {
  if (!value) return ""
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date(value))
  const part = Object.fromEntries(parts.map(({ type, value: partValue }) => [type, partValue]))
  return `${part.year}-${part.month}-${part.day}T${part.hour}:${part.minute}`
}

function csvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`
}

function downloadCsv(filename, rows) {
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n")
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function MetricCard({ label, value, icon: Icon, tone, darkMode }) {
  return (
    <article className={`${panelClass} ${darkMode ? darkPanel : lightPanel}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-xs font-medium ${darkMode ? "text-slate-400" : "text-slate-500"}`}>{label}</p>
          <p className={`mt-3 text-2xl font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>{value}</p>
        </div>
        <span className={`rounded-xl p-2.5 ${tone}`}><Icon size={18} /></span>
      </div>
    </article>
  )
}

function EmptyState({ title, message, darkMode }) {
  return (
    <div className={`rounded-2xl border border-dashed px-5 py-12 text-center ${darkMode ? "border-slate-700 text-slate-400" : "border-slate-300 text-slate-500"}`}>
      <Target size={23} className="mx-auto text-blue-500" />
      <h3 className={`mt-3 text-sm font-bold ${darkMode ? "text-slate-200" : "text-slate-700"}`}>{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm">{message}</p>
    </div>
  )
}

function Badge({ children, darkMode }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${darkMode ? "bg-blue-400/10 text-blue-300" : "bg-blue-50 text-blue-700"}`}>{children}</span>
}

function Performance({ user, darkMode }) {
  const [activeTab, setActiveTab] = useState("Overview")
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [refresh, setRefresh] = useState(0)
  const [dashboard, setDashboard] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [cycles, setCycles] = useState([])
  const [employees, setEmployees] = useState([])
  const [peers, setPeers] = useState([])
  const [goals, setGoals] = useState([])
  const [reviews, setReviews] = useState([])
  const [checkIns, setCheckIns] = useState([])
  const [competencies, setCompetencies] = useState([])
  const [skills, setSkills] = useState([])
  const [plans, setPlans] = useState([])
  const [successionPlans, setSuccessionPlans] = useState([])
  const [appraisals, setAppraisals] = useState([])

  const role = user?.role
  const isAdminHr = ["Admin", "HR"].includes(role)
  const isManager = role === "Manager"
  const isEmployee = role === "Employee"
  const canManageTeam = isAdminHr || isManager
  const visibleTabs = useMemo(
    () => tabs.filter(([name]) => name !== "Appraisals" || canManageTeam),
    [canManageTeam]
  )
  const classInput = `${fieldClass} ${darkMode ? darkInput : lightInput}`
  const textClass = darkMode ? "text-slate-200" : "text-slate-700"
  const mutedClass = darkMode ? "text-slate-400" : "text-slate-500"

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      setError("")
      const baseRequests = [
        api.get("/performance/dashboard"),
        api.get("/performance/analytics"),
        api.get("/performance/cycles"),
        api.get("/performance/employees"),
        api.get("/performance/goals"),
        api.get("/performance/reviews"),
        api.get("/performance/check-ins"),
        api.get("/performance/competencies"),
        api.get("/performance/skills"),
        api.get("/performance/improvement-plans")
      ]
      const optionalRequests = []
      if (canManageTeam) {
        optionalRequests.push(
          api.get("/performance/succession-plans"),
          api.get("/performance/appraisals")
        )
      }
      if (isManager || isEmployee) {
        optionalRequests.push(api.get("/performance/feedback/peers"))
      }
      const [base, optional] = await Promise.all([
        Promise.all(baseRequests),
        Promise.all(optionalRequests)
      ])
      setDashboard(base[0].data.metrics)
      setAnalytics(base[1].data.analytics)
      setCycles(base[2].data.cycles || [])
      setEmployees(base[3].data.employees || [])
      setGoals(base[4].data.goals || [])
      setReviews(base[5].data.reviews || [])
      setCheckIns(base[6].data.checkIns || [])
      setCompetencies(base[7].data.competencies || [])
      setSkills(base[8].data.skills || [])
      setPlans(base[9].data.plans || [])
      if (canManageTeam) {
        setSuccessionPlans(optional[0].data.plans || [])
        setAppraisals(optional[1].data.appraisals || [])
      }
      if (isManager || isEmployee) {
        const peerResult = optional[canManageTeam ? 2 : 0]
        setPeers(peerResult.data.employees || [])
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load performance data.")
    } finally {
      setLoading(false)
    }
  }, [canManageTeam, isEmployee, isManager])

  useEffect(() => {
    loadData()
  }, [loadData, refresh])

  async function runAction(action, successMessage) {
    try {
      setBusy(true)
      await action()
      toast.success(successMessage)
      setRefresh((value) => value + 1)
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || "Unable to complete this action.")
    } finally {
      setBusy(false)
    }
  }

  const activeCycle = cycles.find((cycle) => cycle.status === "Open") || null
  const currentUserId = user?._id || user?.id

  function formValue(form, name) {
    return new FormData(form).get(name)?.toString().trim() || ""
  }

  function sectionClass() {
    return `${panelClass} ${darkMode ? darkPanel : lightPanel}`
  }

  function renderOverview() {
    const metrics = dashboard || {}
    const cards = [
      ["Employees in scope", metrics.employees ?? "—", Users, "bg-blue-50 text-blue-600"],
      ["Active review cycle", metrics.activeCycle?.name || "None", CalendarClock, "bg-violet-50 text-violet-600"],
      ["Goals completed", `${metrics.goalCompletionRate ?? 0}%`, Target, "bg-emerald-50 text-emerald-600"],
      ["Review completion", `${metrics.reviewCompletionRate ?? 0}%`, ClipboardCheck, "bg-indigo-50 text-indigo-600"],
      ["Final review score", metrics.averageFinalScore ?? "—", ShieldCheck, "bg-amber-50 text-amber-600"],
      ["Upcoming check-ins", metrics.upcomingCheckIns ?? 0, HeartHandshake, "bg-cyan-50 text-cyan-700"],
      ["Active improvement plans", metrics.activeImprovementPlans ?? 0, Flag, "bg-rose-50 text-rose-600"]
    ]
    return (
      <div className="space-y-6">
        {isAdminHr && (
          <form
            className={`${sectionClass()} grid gap-3 md:grid-cols-[1.2fr_1fr_1fr_auto]`}
            onSubmit={(event) => {
              event.preventDefault()
              const form = event.currentTarget
              const data = new FormData(form)
              const payload = Object.fromEntries(data.entries())
              runAction(async () => {
                await api.post("/performance/cycles", payload)
                form.reset()
              }, "Review cycle created.")
            }}
          >
            <label className="text-xs font-semibold">Create a review cycle<input name="name" required maxLength={100} placeholder="e.g. FY 2026 Mid-Year" className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Start date<input name="startDate" type="date" required className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">End date<input name="endDate" type="date" required className={`${classInput} mt-1`} /></label>
            <div className="flex items-end"><button className={primaryButton} disabled={busy}><Plus size={16} />Create cycle</button></div>
          </form>
        )}

        {isAdminHr && cycles.length > 0 && (
          <section className={sectionClass()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className={`text-sm font-bold ${textClass}`}>Review cycle workflow</h2>
              <span className={`text-xs ${mutedClass}`}>Draft → Open → Calibration → Completed</span>
            </div>
            <div className="space-y-2">
              {cycles.slice(0, 5).map((cycle) => {
                const next = { Draft: "Open", Open: "Calibration", Calibration: "Completed" }[cycle.status]
                return (
                  <div key={cycle._id} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-2.5 ${darkMode ? "bg-slate-800" : "bg-slate-50"}`}>
                    <div><p className={`text-sm font-semibold ${textClass}`}>{cycle.name}</p><p className={`mt-0.5 text-xs ${mutedClass}`}>{dateOnly(cycle.startDate)} – {dateOnly(cycle.endDate)}</p></div>
                    <div className="flex items-center gap-2"><Badge darkMode={darkMode}>{cycle.status}</Badge>{next && <button className={secondaryButton(darkMode)} disabled={busy} onClick={() => window.confirm(`Move “${cycle.name}” to ${next}?`) && runAction(() => api.patch(`/performance/cycles/${cycle._id}/status`, { status: next }), `Cycle moved to ${next}.`)}>{next}<ChevronRight size={14} /></button>}</div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(([label, value, icon, tone]) => <MetricCard key={label} label={label} value={value} icon={icon} tone={tone} darkMode={darkMode} />)}
        </div>
        <Suspense fallback={<div className={`${sectionClass()} h-64 animate-pulse`} />}>
          <PerformanceCharts analytics={analytics} darkMode={darkMode} />
        </Suspense>
      </div>
    )
  }

  function renderGoals() {
    return (
      <div className="space-y-5">
        {cycles.some((cycle) => cycle.status === "Open") && (
          <form
            className={`${sectionClass()} grid gap-3 md:grid-cols-2 xl:grid-cols-4`}
            onSubmit={(event) => {
              event.preventDefault()
              const form = event.currentTarget
              const employeeId = isEmployee ? currentUserId : formValue(form, "employeeId")
              const keyResults = formValue(form, "keyResults")
                .split("\n")
                .map((line) => line.split("|").map((part) => part.trim()))
                .filter((parts) => parts[0] && parts[1])
                .map(([title, target]) => ({ title, target, progress: 0 }))
              const payload = {
                employeeId,
                cycleId: formValue(form, "cycleId"),
                title: formValue(form, "title"),
                type: formValue(form, "type"),
                category: formValue(form, "category"),
                weight: Number(formValue(form, "weight")),
                dueDate: formValue(form, "dueDate"),
                description: formValue(form, "description"),
                keyResults
              }
              runAction(async () => {
                await api.post("/performance/goals", payload)
                form.reset()
              }, "Goal added to the cycle.")
            }}
          >
            <div className="md:col-span-2 xl:col-span-4"><h2 className={`text-sm font-bold ${textClass}`}>Create an OKR or KRA</h2><p className={`mt-1 text-xs ${mutedClass}`}>Goal weights per employee and cycle must stay at or below 100%.</p></div>
            {!isEmployee && <label className="text-xs font-semibold">Employee<select name="employeeId" required className={`${classInput} mt-1`} defaultValue=""><option value="" disabled>Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId}</option>)}</select></label>}
            <label className="text-xs font-semibold">Review cycle<select name="cycleId" required className={`${classInput} mt-1`} defaultValue={activeCycle?._id || ""}><option value="" disabled>Select cycle</option>{cycles.filter((cycle) => cycle.status === "Open").map((cycle) => <option key={cycle._id} value={cycle._id}>{cycle.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Goal title<input name="title" required maxLength={160} className={`${classInput} mt-1`} placeholder="Deliver measurable outcomes" /></label>
            <label className="text-xs font-semibold">Type<select name="type" className={`${classInput} mt-1`}><option>OKR</option><option>KRA</option></select></label>
            <label className="text-xs font-semibold">Weight (%)<input name="weight" type="number" min="1" max="100" required className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Due date<input name="dueDate" type="date" required className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Category<input name="category" maxLength={80} className={`${classInput} mt-1`} placeholder="Customer impact" /></label>
            <label className="text-xs font-semibold md:col-span-2">Description<textarea name="description" rows="2" maxLength={3000} className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold md:col-span-2">Key results <span className={`font-normal ${mutedClass}`}>(one “title | target” per line)</span><textarea name="keyResults" rows="2" className={`${classInput} mt-1`} placeholder={"Reduce onboarding time | 30 days\nImprove satisfaction | 4.5 / 5"} /></label>
            <div className="flex items-end"><button className={primaryButton} disabled={busy}><Plus size={16} />Add goal</button></div>
          </form>
        )}
        {goals.length ? (
          <div className={`${sectionClass()} overflow-x-auto p-0`}>
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className={darkMode ? "bg-slate-800 text-slate-400" : "bg-slate-50 text-slate-500"}><tr>{!isEmployee && <th className="px-4 py-3">Employee</th>}<th className="px-4 py-3">Goal</th><th className="px-4 py-3">Cycle</th><th className="px-4 py-3">Weight</th><th className="px-4 py-3">Progress</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Due</th><th className="px-4 py-3">Manage</th></tr></thead>
              <tbody>
                {goals.map((goal) => (
                  <tr key={goal._id} className={`border-t ${darkMode ? "border-slate-700" : "border-slate-100"}`}>
                    {!isEmployee && <td className={`px-4 py-3 ${textClass}`}>{goal.employee?.name || "—"}</td>}
                    <td className="px-4 py-3"><p className={`font-semibold ${textClass}`}>{goal.title}</p><p className={`mt-0.5 text-xs ${mutedClass}`}>{goal.type}{goal.category ? ` · ${goal.category}` : ""}</p></td>
                    <td className={`px-4 py-3 ${mutedClass}`}>{goal.cycle?.name || "—"}</td>
                    <td className={`px-4 py-3 ${textClass}`}>{goal.weight}%</td>
                    <td className="px-4 py-3"><div className="flex items-center gap-2"><div className={`h-1.5 w-20 overflow-hidden rounded-full ${darkMode ? "bg-slate-700" : "bg-slate-100"}`}><div className="h-full rounded-full bg-blue-500" style={{ width: `${goal.progress}%` }} /></div><span className={`text-xs ${mutedClass}`}>{goal.progress}%</span></div></td>
                    <td className="px-4 py-3"><Badge darkMode={darkMode}>{goal.status}</Badge></td>
                    <td className={`px-4 py-3 ${mutedClass}`}>{dateOnly(goal.dueDate)}</td>
                    <td className="px-4 py-3">
                      {goal.cycle?.status === "Open" && (
                        <details className="relative">
                          <summary className="cursor-pointer text-xs font-semibold text-blue-600">Edit</summary>
                          <form className={`absolute right-0 z-10 mt-2 w-72 space-y-2 rounded-xl border p-3 shadow-xl ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`} onSubmit={(event) => {
                            event.preventDefault()
                            const form = event.currentTarget
                            const data = new FormData(form)
                            const keyResults = (goal.keyResults || []).map((keyResult, index) => ({
                              ...keyResult,
                              progress: Number(data.get(`keyResultProgress-${index}`))
                            }))
                            const progress = keyResults.length
                              ? keyResults.reduce((total, result) => total + result.progress, 0) / keyResults.length
                              : Number(data.get("progress"))
                            runAction(() => api.put(`/performance/goals/${goal._id}`, {
                              title: goal.title,
                              type: goal.type,
                              weight: goal.weight,
                              dueDate: goal.dueDate,
                              keyResults,
                              progress,
                              status: data.get("status")
                            }), "Goal progress updated.")
                          }}>
                            {goal.keyResults?.length ? goal.keyResults.map((keyResult, index) => (
                              <label key={`${goal._id}-${keyResult.title}`} className="block text-xs font-semibold">
                                {keyResult.title} ({keyResult.target}) · progress (%)
                                <input name={`keyResultProgress-${index}`} type="number" min="0" max="100" defaultValue={keyResult.progress} className={`${classInput} mt-1`} />
                              </label>
                            )) : (
                              <label className="block text-xs font-semibold">Progress (%)<input name="progress" type="number" min="0" max="100" defaultValue={goal.progress} className={`${classInput} mt-1`} /></label>
                            )}
                            <label className="block text-xs font-semibold">Status<select name="status" defaultValue={goal.status} className={`${classInput} mt-1`}>{["Not Started", "In Progress", "At Risk", "Completed"].map((status) => <option key={status}>{status}</option>)}</select></label>
                            <button className={primaryButton} disabled={busy}>Save progress</button>
                          </form>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState darkMode={darkMode} title="No goals in scope" message="Create an OKR or KRA in an open review cycle to start tracking outcomes." />}
      </div>
    )
  }

  function renderReviews() {
    const reviewCycles = cycles.filter((cycle) => cycle.status === "Open")
    return (
      <div className="space-y-5">
        {reviewCycles.length > 0 && (
          <form className={`${sectionClass()} grid gap-3 md:grid-cols-2 xl:grid-cols-4`} onSubmit={(event) => {
            event.preventDefault()
            const form = event.currentTarget
            const employeeId = isEmployee ? currentUserId : formValue(form, "employeeId")
            const outcomesWeight = Number(formValue(form, "outcomesWeight"))
            const collaborationWeight = Number(formValue(form, "collaborationWeight"))
            if (outcomesWeight + collaborationWeight !== 100) {
              toast.error("Review rating weights must total 100%.")
              return
            }
            const payload = {
              cycleId: formValue(form, "cycleId"),
              employeeId,
              type: isEmployee ? "Self" : "Manager",
              ratings: [
                { category: "Goals and outcomes", rating: Number(formValue(form, "outcomes")), weight: Number(formValue(form, "outcomesWeight")) },
                { category: "Collaboration and growth", rating: Number(formValue(form, "collaboration")), weight: Number(formValue(form, "collaborationWeight")) }
              ],
              strengths: formValue(form, "strengths"),
              improvementAreas: formValue(form, "improvementAreas"),
              summary: formValue(form, "summary")
            }
            runAction(async () => {
              const { data } = await api.post("/performance/reviews", payload)
              await api.post(`/performance/reviews/${data.review._id}/submit`)
              form.reset()
            }, "Review submitted for calibration.")
          }}>
            <div className="md:col-span-2 xl:col-span-4"><h2 className={`text-sm font-bold ${textClass}`}>{isEmployee ? "Submit your self-review" : "Submit a manager review"}</h2><p className={`mt-1 text-xs ${mutedClass}`}>Set category weights to total 100%. Your weighted score is calculated on the server.</p></div>
            {!isEmployee && <label className="text-xs font-semibold">Employee<select name="employeeId" required defaultValue="" className={`${classInput} mt-1`}><option value="" disabled>Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId}</option>)}</select></label>}
            <label className="text-xs font-semibold">Cycle<select name="cycleId" required defaultValue={activeCycle?._id || ""} className={`${classInput} mt-1`}><option value="" disabled>Select cycle</option>{reviewCycles.map((cycle) => <option key={cycle._id} value={cycle._id}>{cycle.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Goals and outcomes (1–5)<input name="outcomes" type="number" required min="1" max="5" defaultValue="3" className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Outcomes weight (%)<input name="outcomesWeight" type="number" required min="1" max="99" defaultValue="70" className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Collaboration and growth (1–5)<input name="collaboration" type="number" required min="1" max="5" defaultValue="3" className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Collaboration weight (%)<input name="collaborationWeight" type="number" required min="1" max="99" defaultValue="30" className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Strengths<textarea name="strengths" rows="2" maxLength={3000} className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Growth areas<textarea name="improvementAreas" rows="2" maxLength={3000} className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold md:col-span-2">Summary<textarea name="summary" rows="2" maxLength={3000} className={`${classInput} mt-1`} /></label>
            <div className="flex items-end"><button className={primaryButton} disabled={busy}><ClipboardCheck size={16} />Submit review</button></div>
          </form>
        )}

        {(isEmployee || isManager) && peers.length > 1 && (
          <form className={`${sectionClass()} grid gap-3 md:grid-cols-2 xl:grid-cols-4`} onSubmit={(event) => {
            event.preventDefault()
            const form = event.currentTarget
            runAction(async () => {
              await api.post("/performance/feedback", {
                employeeId: formValue(form, "employeeId"),
                cycleId: formValue(form, "cycleId"),
                rating: Number(formValue(form, "rating")),
                comment: formValue(form, "comment")
              })
              form.reset()
            }, "Confidential feedback submitted.")
          }}>
            <div className="md:col-span-2 xl:col-span-4"><h2 className={`text-sm font-bold ${textClass}`}>Confidential 360° feedback</h2><p className={`mt-1 text-xs ${mutedClass}`}>Responses are hidden until at least three colleagues have contributed. Your identity is never returned with feedback.</p></div>
            <label className="text-xs font-semibold">Colleague<select name="employeeId" required defaultValue="" className={`${classInput} mt-1`}><option value="" disabled>Select colleague</option>{peers.filter((peer) => peer._id !== currentUserId).map((peer) => <option key={peer._id} value={peer._id}>{peer.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Cycle<select name="cycleId" required defaultValue={activeCycle?._id || ""} className={`${classInput} mt-1`}><option value="" disabled>Select cycle</option>{reviewCycles.map((cycle) => <option key={cycle._id} value={cycle._id}>{cycle.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Rating (1–5)<input name="rating" type="number" min="1" max="5" defaultValue="4" required className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Feedback<textarea name="comment" required minLength={10} maxLength={2000} rows="2" className={`${classInput} mt-1`} /></label>
            <div className="flex items-end"><button className={primaryButton} disabled={busy}><ShieldCheck size={16} />Submit anonymously</button></div>
          </form>
        )}

        {reviews.length ? (
          <div className={`${sectionClass()} overflow-x-auto p-0`}>
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className={darkMode ? "bg-slate-800 text-slate-400" : "bg-slate-50 text-slate-500"}><tr>{!isEmployee && <th className="px-4 py-3">Employee</th>}<th className="px-4 py-3">Cycle</th><th className="px-4 py-3">Review</th><th className="px-4 py-3">Score</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Reviewer</th><th className="px-4 py-3">Workflow</th></tr></thead>
              <tbody>{reviews.map((review) => <tr key={review._id} className={`border-t ${darkMode ? "border-slate-700" : "border-slate-100"}`}>
                {!isEmployee && <td className={`px-4 py-3 ${textClass}`}>{review.employee?.name || "—"}</td>}
                <td className={`px-4 py-3 ${mutedClass}`}>{review.cycle?.name || "—"}</td>
                <td className={`px-4 py-3 ${textClass}`}>{review.type}</td>
                <td className={`px-4 py-3 font-semibold ${textClass}`}>{review.overallScore ?? "—"} / 5</td>
                <td className="px-4 py-3"><Badge darkMode={darkMode}>{review.status}</Badge></td>
                <td className={`px-4 py-3 ${mutedClass}`}>{review.reviewer?.name || "—"}</td>
                <td className="px-4 py-3">
                  {isAdminHr && review.status === "Submitted" && review.cycle?.status === "Calibration" && <button className={secondaryButton(darkMode)} disabled={busy} onClick={() => window.confirm("Finalize and lock this review?") && runAction(() => api.post(`/performance/reviews/${review._id}/finalize`), "Review finalized.")}><Check size={14} />Finalize</button>}
                  {isAdminHr && review.status === "Finalized" && review.cycle?.status === "Calibration" && <button className={secondaryButton(darkMode)} disabled={busy} onClick={() => window.confirm("Reopen this finalized review for correction?") && runAction(() => api.post(`/performance/reviews/${review._id}/reopen`), "Review reopened.")}>Reopen</button>}
                  {review.status === "Finalized" && (
                    <button className={`${secondaryButton(darkMode)} ml-2`} onClick={async () => {
                      try {
                        const { data } = await api.get(`/performance/feedback/${review.employee?._id}/${review.cycle?._id}`)
                        if (data.summary.suppressed) toast("360° results are private until the minimum group size is reached.")
                        else toast.success(`360° average ${data.summary.averageRating}/5 from ${data.summary.responseCount} responses.`)
                      } catch (requestError) {
                        toast.error(requestError.response?.data?.message || "Unable to load feedback summary.")
                      }
                    }}>360° summary</button>
                  )}
                </td>
              </tr>)}</tbody>
            </table>
          </div>
        ) : <EmptyState darkMode={darkMode} title="No reviews yet" message="Reviews will appear here when an open cycle receives self or manager submissions." />}
      </div>
    )
  }

  function renderCheckIns() {
    return (
      <div className="space-y-5">
        <form className={`${sectionClass()} grid gap-3 md:grid-cols-2 xl:grid-cols-4`} onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const employeeId = isEmployee ? currentUserId : formValue(form, "employeeId")
          const actionDescriptions = formValue(form, "actions").split("\n").map((item) => item.trim()).filter(Boolean)
          const actionDueDate = formValue(form, "actionDueDate")
          if (actionDescriptions.length && !actionDueDate) {
            toast.error("Choose a due date for the check-in action items.")
            return
          }
          const actionItems = actionDescriptions.map((description) => ({
            description,
            assignedTo: employeeId,
            dueDate: actionDueDate
          }))
          const payload = {
            employeeId,
            scheduledAt: fromIndiaInput(formValue(form, "scheduledAt")),
            durationMinutes: Number(formValue(form, "durationMinutes")),
            ...(isAdminHr && formValue(form, "managerId") ? { managerId: formValue(form, "managerId") } : {}),
            ...(actionItems.length ? { actionItems } : {})
          }
          runAction(async () => {
            await api.post("/performance/check-ins", payload)
            form.reset()
          }, "One-on-one scheduled.")
        }}>
          <div className="md:col-span-2 xl:col-span-4"><h2 className={`text-sm font-bold ${textClass}`}>Schedule a one-on-one</h2><p className={`mt-1 text-xs ${mutedClass}`}>Meeting times are stored and displayed in Asia/Kolkata.</p></div>
          {!isEmployee && <label className="text-xs font-semibold">Employee<select name="employeeId" required defaultValue="" className={`${classInput} mt-1`}><option value="" disabled>Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name} · {employee.employeeId}</option>)}</select></label>}
          {isAdminHr && <label className="text-xs font-semibold">Manager<select name="managerId" defaultValue="" className={`${classInput} mt-1`}><option value="">Department head</option>{employees.filter((employee) => employee.role === "Manager").map((employee) => <option key={employee._id} value={employee._id}>{employee.name}</option>)}</select></label>}
          <label className="text-xs font-semibold">Date & time<input name="scheduledAt" type="datetime-local" required className={`${classInput} mt-1`} /></label>
          <label className="text-xs font-semibold">Duration (minutes)<input name="durationMinutes" type="number" min="15" max="180" defaultValue="30" className={`${classInput} mt-1`} /></label>
          {canManageTeam && <label className="text-xs font-semibold md:col-span-2">Action items <span className={`font-normal ${mutedClass}`}>(one per line; assigned to the employee)</span><textarea name="actions" rows="2" className={`${classInput} mt-1`} /></label>}
          {canManageTeam && <label className="text-xs font-semibold">Action due date<input name="actionDueDate" type="date" className={`${classInput} mt-1`} /></label>}
          <div className="flex items-end"><button className={primaryButton} disabled={busy}><Plus size={16} />Schedule</button></div>
        </form>
        {checkIns.length ? <div className="grid gap-3 xl:grid-cols-2">{checkIns.map((checkIn) => (
          <article key={checkIn._id} className={sectionClass()}>
            <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className={`font-bold ${textClass}`}>{checkIn.employee?.name || "My check-in"} <span className={`font-normal ${mutedClass}`}>with {checkIn.manager?.name || "manager"}</span></p><p className={`mt-1 text-xs ${mutedClass}`}>{dateTime(checkIn.scheduledAt)} · {checkIn.durationMinutes} min</p></div>
            <div className="flex items-center gap-2"><Badge darkMode={darkMode}>{checkIn.status}</Badge>{canManageTeam && checkIn.status === "Scheduled" && <><button className={secondaryButton(darkMode)} disabled={busy} onClick={() => runAction(() => api.patch(`/performance/check-ins/${checkIn._id}`, { status: "Completed" }), "Check-in marked complete.")}><Check size={14} />Complete</button><button className={secondaryButton(darkMode)} disabled={busy} onClick={() => window.confirm("Cancel this one-on-one?") && runAction(() => api.patch(`/performance/check-ins/${checkIn._id}`, { status: "Cancelled" }), "Check-in cancelled.")}><X size={14} />Cancel</button></>}</div>
            </div>
            {checkIn.status === "Scheduled" && (
            <details className="mt-3">
              <summary className="cursor-pointer text-xs font-semibold text-blue-600">Update notes or reschedule</summary>
              <form className={`mt-3 grid gap-2 rounded-xl p-3 md:grid-cols-2 ${darkMode ? "bg-slate-800" : "bg-slate-50"}`} onSubmit={(event) => {
                event.preventDefault()
                const form = event.currentTarget
                const payload = canManageTeam
                  ? {
                      scheduledAt: fromIndiaInput(formValue(form, "scheduledAt")),
                      durationMinutes: Number(formValue(form, "durationMinutes")),
                      managerNotes: formValue(form, "managerNotes")
                    }
                  : { employeeNotes: formValue(form, "employeeNotes") }
                runAction(() => api.patch(`/performance/check-ins/${checkIn._id}`, payload), "Check-in updated.")
              }}>
                {canManageTeam ? (
                  <>
                    <label className="text-xs font-semibold">Date & time<input name="scheduledAt" type="datetime-local" required defaultValue={toIndiaInput(checkIn.scheduledAt)} className={`${classInput} mt-1`} /></label>
                    <label className="text-xs font-semibold">Duration<input name="durationMinutes" type="number" min="15" max="180" defaultValue={checkIn.durationMinutes} className={`${classInput} mt-1`} /></label>
                    <label className="text-xs font-semibold md:col-span-2">Manager notes<textarea name="managerNotes" maxLength={4000} rows="2" defaultValue={checkIn.managerNotes || ""} className={`${classInput} mt-1`} /></label>
                  </>
                ) : (
                  <label className="text-xs font-semibold md:col-span-2">Your notes<textarea name="employeeNotes" maxLength={4000} rows="2" defaultValue={checkIn.employeeNotes || ""} className={`${classInput} mt-1`} /></label>
                )}
                <div className="flex items-end"><button className={primaryButton} disabled={busy}>Save updates</button></div>
              </form>
            </details>
            )}
            {(checkIn.employeeNotes || checkIn.managerNotes) && <div className={`mt-3 grid gap-3 rounded-xl p-3 text-xs ${darkMode ? "bg-slate-800" : "bg-slate-50"}`}><p><strong>Employee notes:</strong> {checkIn.employeeNotes || "—"}</p><p><strong>Manager notes:</strong> {checkIn.managerNotes || "—"}</p></div>}
            {checkIn.actionItems?.length > 0 && <div className="mt-3 space-y-2">{checkIn.actionItems.map((action) => <div key={action._id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${darkMode ? "bg-slate-800" : "bg-slate-50"}`}><span className={textClass}>{action.description} · due {dateOnly(action.dueDate)}</span>{action.task ? <Badge darkMode={darkMode}>{action.task.taskId}</Badge> : canManageTeam && <button className="font-semibold text-blue-600" disabled={busy} onClick={() => runAction(() => api.post(`/performance/check-ins/${checkIn._id}/actions/${action._id}/task`), "Action item added to Tasks.")}>Create task</button>}</div>)}</div>}
          </article>
        ))}</div> : <EmptyState darkMode={darkMode} title="No one-on-ones scheduled" message="Schedule regular check-ins to support progress, wellbeing, and development." />}
      </div>
    )
  }

  function renderSkills() {
    return (
      <div className="space-y-5">
        {isAdminHr && (
          <form className={`${sectionClass()} grid gap-3 md:grid-cols-2 xl:grid-cols-4`} onSubmit={(event) => {
            event.preventDefault()
            const form = event.currentTarget
            runAction(async () => {
              await api.post("/performance/competencies", {
                name: formValue(form, "name"),
                category: formValue(form, "category"),
                description: formValue(form, "description")
              })
              form.reset()
            }, "Competency added.")
          }}>
            <h2 className={`text-sm font-bold md:col-span-2 xl:col-span-4 ${textClass}`}>Competency library</h2>
            <label className="text-xs font-semibold">Competency<input name="name" required maxLength={100} className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Category<input name="category" required maxLength={80} className={`${classInput} mt-1`} placeholder="Leadership, technical, communication..." /></label>
            <label className="text-xs font-semibold">Description<input name="description" maxLength={1000} className={`${classInput} mt-1`} /></label>
            <div className="flex items-end"><button className={primaryButton} disabled={busy}><Plus size={16} />Add competency</button></div>
          </form>
        )}
        {competencies.length > 0 && (
          <form className={`${sectionClass()} grid gap-3 md:grid-cols-2 xl:grid-cols-4`} onSubmit={(event) => {
            event.preventDefault()
            const form = event.currentTarget
            const competency = competencies.find((item) => item._id === formValue(form, "competencyId"))
            const payload = {
              competencyId: formValue(form, "competencyId"),
              ...(isEmployee ? { selfRating: Number(formValue(form, "rating")) } : { assessedRating: Number(formValue(form, "rating")), notes: formValue(form, "notes") }),
              ...(!isEmployee ? { employeeId: formValue(form, "employeeId") } : {})
            }
            runAction(async () => {
              await api.put("/performance/skills", payload)
              form.reset()
            }, `${competency?.name || "Skill"} profile updated.`)
          }}>
            <h2 className={`text-sm font-bold md:col-span-2 xl:col-span-4 ${textClass}`}>{isEmployee ? "Add a self-assessment" : "Assess a skill"}</h2>
            {!isEmployee && <label className="text-xs font-semibold">Employee<select name="employeeId" required defaultValue="" className={`${classInput} mt-1`}><option value="" disabled>Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name}</option>)}</select></label>}
            <label className="text-xs font-semibold">Competency<select name="competencyId" required defaultValue="" className={`${classInput} mt-1`}><option value="" disabled>Select competency</option>{competencies.map((item) => <option key={item._id} value={item._id}>{item.category} · {item.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Rating (1–5)<input name="rating" type="number" min="1" max="5" defaultValue="3" required className={`${classInput} mt-1`} /></label>
            {!isEmployee && <label className="text-xs font-semibold">Assessor notes<input name="notes" maxLength={1000} className={`${classInput} mt-1`} /></label>}
            <div className="flex items-end"><button className={primaryButton} disabled={busy}><Sparkles size={16} />Save rating</button></div>
          </form>
        )}
        {skills.length ? <div className={`${sectionClass()} overflow-x-auto p-0`}><table className="w-full min-w-[700px] text-left text-sm">
          <thead className={darkMode ? "bg-slate-800 text-slate-400" : "bg-slate-50 text-slate-500"}><tr>{!isEmployee && <th className="px-4 py-3">Employee</th>}<th className="px-4 py-3">Competency</th><th className="px-4 py-3">Self</th><th className="px-4 py-3">Assessed</th><th className="px-4 py-3">Assessor</th><th className="px-4 py-3">Notes</th></tr></thead>
          <tbody>{skills.map((skill) => <tr key={skill._id} className={`border-t ${darkMode ? "border-slate-700" : "border-slate-100"}`}>{!isEmployee && <td className={`px-4 py-3 ${textClass}`}>{skill.employee?.name}</td>}<td className={`px-4 py-3 ${textClass}`}>{skill.competency?.name || "—"}<span className={`ml-2 text-xs ${mutedClass}`}>{skill.competency?.category}</span></td><td className={`px-4 py-3 ${textClass}`}>{skill.selfRating ?? "—"}</td><td className={`px-4 py-3 ${textClass}`}>{skill.assessedRating ?? "—"}</td><td className={`px-4 py-3 ${mutedClass}`}>{skill.assessedBy?.name || "—"}</td><td className={`px-4 py-3 ${mutedClass}`}>{skill.notes || "—"}</td></tr>)}</tbody>
        </table></div> : <EmptyState darkMode={darkMode} title="No skill ratings recorded" message="Add competencies first, then let employees self-assess and authorized managers record assessments." />}
      </div>
    )
  }

  function renderTalent() {
    return (
      <div className="space-y-5">
        {canManageTeam && (
          <form className={`${sectionClass()} grid gap-3 md:grid-cols-2 xl:grid-cols-4`} onSubmit={(event) => {
            event.preventDefault()
            const form = event.currentTarget
            const employeeId = formValue(form, "employeeId")
            const milestones = formValue(form, "milestones").split("\n").map((title) => title.trim()).filter(Boolean).map((title) => ({ title, dueDate: formValue(form, "endDate") }))
            runAction(async () => {
              await api.post("/performance/improvement-plans", {
                employeeId,
                reason: formValue(form, "reason"),
                startDate: formValue(form, "startDate"),
                endDate: formValue(form, "endDate"),
                milestones
              })
              form.reset()
            }, "Performance improvement plan created.")
          }}>
            <div className="md:col-span-2 xl:col-span-4"><h2 className={`text-sm font-bold ${textClass}`}>Performance improvement plan</h2><p className={`mt-1 text-xs ${mutedClass}`}>A documented, time-bound development workflow with milestones and status history.</p></div>
            <label className="text-xs font-semibold">Employee<select name="employeeId" required defaultValue="" className={`${classInput} mt-1`}><option value="" disabled>Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Start date<input name="startDate" type="date" required className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">End date<input name="endDate" type="date" required className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Reason<textarea name="reason" required maxLength={3000} rows="2" className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold md:col-span-2">Milestones <span className={`font-normal ${mutedClass}`}>(one per line)</span><textarea name="milestones" required rows="2" className={`${classInput} mt-1`} /></label>
            <div className="flex items-end"><button className={primaryButton} disabled={busy}><Plus size={16} />Create plan</button></div>
          </form>
        )}
        {plans.length > 0 && <div className="grid gap-3 xl:grid-cols-2">{plans.map((plan) => <article key={plan._id} className={sectionClass()}>
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className={`font-bold ${textClass}`}>{plan.employee?.name || "Employee plan"}</p><p className={`mt-1 text-xs ${mutedClass}`}>{dateOnly(plan.startDate)} – {dateOnly(plan.endDate)}</p></div><Badge darkMode={darkMode}>{plan.status}</Badge></div>
          <p className={`mt-3 text-sm ${textClass}`}>{plan.reason}</p>
          <ul className={`mt-3 space-y-1 text-xs ${mutedClass}`}>{plan.milestones.map((milestone) => <li key={milestone._id}>• {milestone.title} · due {dateOnly(milestone.dueDate)} {milestone.completedAt ? "· complete" : ""}</li>)}</ul>
          {canManageTeam && ["Active", "Escalated"].includes(plan.status) && <div className="mt-3 flex gap-2">{["Completed", "Escalated"].filter((status) => status !== plan.status).map((status) => <button key={status} className={secondaryButton(darkMode)} disabled={busy} onClick={() => window.confirm(`Mark this plan ${status.toLowerCase()}?`) && runAction(() => api.patch(`/performance/improvement-plans/${plan._id}`, { status, note: `Changed to ${status}` }), `Plan marked ${status.toLowerCase()}.`)}>{status}</button>)}</div>}
        </article>)}</div>}

        {canManageTeam && (
          <form className={`${sectionClass()} grid gap-3 md:grid-cols-2 xl:grid-cols-4`} onSubmit={(event) => {
            event.preventDefault()
            const form = event.currentTarget
            const successorId = formValue(form, "successorId")
            const incumbentId = formValue(form, "incumbentId")
            runAction(async () => {
              await api.post("/performance/succession-plans", {
                department: formValue(form, "department"),
                roleTitle: formValue(form, "roleTitle"),
                criticality: formValue(form, "criticality"),
                incumbent: incumbentId || null,
                successors: successorId ? [{
                  employee: successorId,
                  readiness: formValue(form, "readiness"),
                  developmentNeeds: formValue(form, "developmentNeeds")
                }] : []
              })
              form.reset()
            }, "Succession plan saved.")
          }}>
            <div className="md:col-span-2 xl:col-span-4"><h2 className={`text-sm font-bold ${textClass}`}>Succession and readiness planning</h2><p className={`mt-1 text-xs ${mutedClass}`}>Restricted to HR/Admin and the authorized department head. This does not change role, employment, or compensation.</p></div>
            {isAdminHr
              ? <label className="text-xs font-semibold">Department<select name="department" required defaultValue="" className={`${classInput} mt-1`}><option value="" disabled>Select department</option>{[...new Set(employees.map((employee) => employee.department).filter(Boolean))].map((department) => <option key={department}>{department}</option>)}</select></label>
              : <label className="text-xs font-semibold">Department<input name="department" required readOnly value={user.department || ""} className={`${classInput} mt-1`} /></label>}
            <label className="text-xs font-semibold">Critical role<input name="roleTitle" required maxLength={120} className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Incumbent<select name="incumbentId" defaultValue="" className={`${classInput} mt-1`}><option value="">Unassigned</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Potential successor<select name="successorId" defaultValue="" className={`${classInput} mt-1`}><option value="">None yet</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Readiness<select name="readiness" className={`${classInput} mt-1`}><option>Ready Now</option><option>1-2 Years</option><option>3-5 Years</option></select></label>
            <label className="text-xs font-semibold">Criticality<select name="criticality" className={`${classInput} mt-1`}><option>Medium</option><option>High</option><option>Low</option></select></label>
            <label className="text-xs font-semibold">Development needs<input name="developmentNeeds" maxLength={1000} className={`${classInput} mt-1`} /></label>
            <div className="flex items-end"><button className={primaryButton} disabled={busy}><Plus size={16} />Save plan</button></div>
          </form>
        )}
        {successionPlans.length > 0 && <div className="grid gap-3 xl:grid-cols-2">{successionPlans.map((plan) => <article key={plan._id} className={sectionClass()}>
          <div className="flex items-center justify-between gap-3"><div><p className={`font-bold ${textClass}`}>{plan.roleTitle}</p><p className={`mt-1 text-xs ${mutedClass}`}>{plan.department} · incumbent {plan.incumbent?.name || "Open role"}</p></div><Badge darkMode={darkMode}>{plan.criticality} criticality</Badge></div>
          <div className="mt-3 space-y-2">{plan.successors.map((successor) => <p key={successor.employee?._id} className={`rounded-xl px-3 py-2 text-sm ${darkMode ? "bg-slate-800" : "bg-slate-50"} ${textClass}`}>{successor.employee?.name} · {successor.readiness}{successor.developmentNeeds ? <span className={`block pt-1 text-xs ${mutedClass}`}>{successor.developmentNeeds}</span> : null}</p>)}</div>
        </article>)}</div>}
        {!canManageTeam && plans.length === 0 && <EmptyState darkMode={darkMode} title="No development plans" message="Your authorized development plan and milestones will appear here." />}
      </div>
    )
  }

  function renderAppraisals() {
    return (
      <div className="space-y-5">
        {canManageTeam && cycles.some((cycle) => cycle.status === "Calibration") && (
          <form className={`${sectionClass()} grid gap-3 md:grid-cols-2 xl:grid-cols-4`} onSubmit={(event) => {
            event.preventDefault()
            const form = event.currentTarget
            runAction(async () => {
              await api.post("/performance/appraisals", {
                employeeId: formValue(form, "employeeId"),
                cycleId: formValue(form, "cycleId"),
                promotionRecommendation: formValue(form, "promotionRecommendation"),
                salaryRecommendation: formValue(form, "salaryRecommendation") || null,
                bonusRecommendation: formValue(form, "bonusRecommendation") || null,
                rationale: formValue(form, "rationale")
              })
              form.reset()
            }, "Appraisal submitted for approval.")
          }}>
            <div className="md:col-span-2 xl:col-span-4"><h2 className={`text-sm font-bold ${textClass}`}>Confidential appraisal</h2><p className={`mt-1 text-xs ${mutedClass}`}>Recommendations require a finalized manager review. Approval records a decision only; payroll and employee salary data remain unchanged.</p></div>
            <label className="text-xs font-semibold">Employee<select name="employeeId" required defaultValue="" className={`${classInput} mt-1`}><option value="" disabled>Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Cycle<select name="cycleId" required defaultValue="" className={`${classInput} mt-1`}><option value="" disabled>Select calibration cycle</option>{cycles.filter((cycle) => cycle.status === "Calibration").map((cycle) => <option key={cycle._id} value={cycle._id}>{cycle.name}</option>)}</select></label>
            <label className="text-xs font-semibold">Promotion recommendation<input name="promotionRecommendation" maxLength={1000} className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Recommended salary (INR)<input name="salaryRecommendation" type="number" min="0" step="1" className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold">Recommended bonus (INR)<input name="bonusRecommendation" type="number" min="0" step="1" className={`${classInput} mt-1`} /></label>
            <label className="text-xs font-semibold md:col-span-2">Rationale<textarea name="rationale" required maxLength={3000} rows="2" className={`${classInput} mt-1`} /></label>
            <div className="flex items-end"><button className={primaryButton} disabled={busy}><FileText size={16} />Submit appraisal</button></div>
          </form>
        )}
        {appraisals.length ? <div className={`${sectionClass()} overflow-x-auto p-0`}><table className="w-full min-w-[800px] text-left text-sm">
          <thead className={darkMode ? "bg-slate-800 text-slate-400" : "bg-slate-50 text-slate-500"}><tr><th className="px-4 py-3">Employee</th><th className="px-4 py-3">Cycle</th><th className="px-4 py-3">Promotion</th><th className="px-4 py-3">Salary recommendation</th><th className="px-4 py-3">Bonus</th><th className="px-4 py-3">Status / decision</th></tr></thead>
          <tbody>{appraisals.map((appraisal) => <tr key={appraisal._id} className={`border-t ${darkMode ? "border-slate-700" : "border-slate-100"}`}><td className={`px-4 py-3 ${textClass}`}>{appraisal.employee?.name}</td><td className={`px-4 py-3 ${mutedClass}`}>{appraisal.cycle?.name}</td><td className={`px-4 py-3 ${textClass}`}>{appraisal.promotionRecommendation || "—"}</td><td className={`px-4 py-3 ${textClass}`}>{appraisal.salaryRecommendation == null ? "—" : `₹${Number(appraisal.salaryRecommendation).toLocaleString("en-IN")}`}</td><td className={`px-4 py-3 ${textClass}`}>{appraisal.bonusRecommendation == null ? "—" : `₹${Number(appraisal.bonusRecommendation).toLocaleString("en-IN")}`}</td><td className="px-4 py-3"><div className="flex flex-wrap items-center gap-2"><Badge darkMode={darkMode}>{appraisal.status}</Badge>{isAdminHr && appraisal.status === "Pending Approval" && <><button className={secondaryButton(darkMode)} disabled={busy} onClick={() => window.confirm(`Approve the appraisal for ${appraisal.employee?.name}? No payroll records will change.`) && runAction(() => api.patch(`/performance/appraisals/${appraisal._id}/decision`, { status: "Approved" }), "Appraisal approved.")}><Check size={13} />Approve</button><button className={secondaryButton(darkMode)} disabled={busy} onClick={() => window.confirm(`Decline the appraisal for ${appraisal.employee?.name}?`) && runAction(() => api.patch(`/performance/appraisals/${appraisal._id}/decision`, { status: "Declined" }), "Appraisal declined.")}><X size={13} />Decline</button></>}</div></td></tr>)}</tbody>
        </table></div> : <EmptyState darkMode={darkMode} title="No appraisals recorded" message="Once a cycle enters calibration and manager reviews are finalized, confidential appraisal recommendations can be submitted." />}
      </div>
    )
  }

  function renderReports() {
    return (
      <div className="space-y-5">
        <section className={sectionClass()}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div><h2 className={`text-sm font-bold ${textClass}`}>Performance data exports</h2><p className={`mt-1 text-xs ${mutedClass}`}>Exports are generated from the currently authorized employee scope and database records.</p></div>
            <div className="flex flex-wrap gap-2">
              <button className={secondaryButton(darkMode)} disabled={busy} onClick={async () => {
                try {
                  const { data } = await api.get("/performance/report")
                  await downloadPerformanceReport(data.report)
                } catch (requestError) {
                  toast.error(requestError.response?.data?.message || "Unable to generate performance PDF.")
                }
              }}><FileText size={15} />Export report PDF</button>
              <button className={secondaryButton(darkMode)} disabled={busy} onClick={async () => {
                try {
                  const { data } = await api.get("/performance/report")
                  const rows = [["Employee", "Employee ID", "Department", "Cycle", "Goal", "Type", "Weight", "Progress", "Status"]]
                  data.report.goals.forEach((goal) => rows.push([
                    goal.employee?.name, goal.employee?.employeeId, goal.employee?.department,
                    goal.cycle, goal.title, goal.type, goal.weight, goal.progress, goal.status
                  ]))
                  downloadCsv("vividnex-performance-goals.csv", rows)
                } catch (requestError) {
                  toast.error(requestError.response?.data?.message || "Unable to export goal report.")
                }
              }}><Download size={15} />Export goals CSV</button>
              <button className={secondaryButton(darkMode)} disabled={busy} onClick={async () => {
                try {
                  const { data } = await api.get("/performance/report")
                  const rows = [["Employee", "Employee ID", "Department", "Cycle", "Score", "Finalized at", "Strengths", "Growth areas"]]
                  data.report.reviews.forEach((review) => rows.push([
                    review.employee?.name, review.employee?.employeeId, review.employee?.department,
                    review.cycle, review.score, dateTime(review.finalizedAt),
                    review.strengths, review.improvementAreas
                  ]))
                  downloadCsv("vividnex-performance-reviews.csv", rows)
                } catch (requestError) {
                  toast.error(requestError.response?.data?.message || "Unable to export review report.")
                }
              }}><Download size={15} />Export reviews CSV</button>
            </div>
          </div>
        </section>
        <Suspense fallback={<div className={`${sectionClass()} h-64 animate-pulse`} />}>
          <PerformanceCharts analytics={analytics} darkMode={darkMode} />
        </Suspense>
      </div>
    )
  }

  if (loading) {
    return <div role="status" className="space-y-4"><div className={`h-12 animate-pulse rounded-2xl ${darkMode ? "bg-slate-800" : "bg-slate-100"}`} /><div className="grid gap-4 md:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className={`h-28 animate-pulse rounded-2xl ${darkMode ? "bg-slate-800" : "bg-slate-100"}`} />)}</div><p className={`text-center text-sm ${mutedClass}`}>Loading performance data…</p></div>
  }

  if (error) {
    return <div className={`${sectionClass()} text-center`}><p className="font-semibold text-rose-600">{error}</p><button className={`${primaryButton} mt-4`} onClick={() => setRefresh((value) => value + 1)}><RefreshCw size={15} />Retry</button></div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">People development</p>
          <h1 className={`mt-1 text-2xl font-bold ${darkMode ? "text-white" : "text-slate-900"}`}>Performance & Talent</h1>
          <p className={`mt-1 text-sm ${mutedClass}`}>Goals, coaching, reviews, growth and succession planning in one secure workspace.</p>
        </div>
        <button className={secondaryButton(darkMode)} disabled={busy} onClick={() => setRefresh((value) => value + 1)}><RefreshCw size={15} />Refresh</button>
      </div>

      <nav className={`flex gap-1 overflow-x-auto rounded-2xl border p-1.5 ${darkMode ? "border-slate-700 bg-[#101c2f]" : "border-slate-200 bg-white"}`} aria-label="Performance sections">
        {visibleTabs.map(([name, Icon]) => (
          <button key={name} onClick={() => setActiveTab(name)} className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${activeTab === name ? "bg-blue-600 text-white shadow-sm" : darkMode ? "text-slate-300 hover:bg-slate-800" : "text-slate-600 hover:bg-slate-100"}`}>
            <Icon size={15} />{name}
          </button>
        ))}
      </nav>

      {activeTab === "Overview" && renderOverview()}
      {activeTab === "Goals & OKRs" && renderGoals()}
      {activeTab === "Reviews" && renderReviews()}
      {activeTab === "Check-ins" && renderCheckIns()}
      {activeTab === "Skills" && renderSkills()}
      {activeTab === "Talent" && renderTalent()}
      {activeTab === "Appraisals" && renderAppraisals()}
      {activeTab === "Reports" && renderReports()}
    </div>
  )
}

export default Performance
