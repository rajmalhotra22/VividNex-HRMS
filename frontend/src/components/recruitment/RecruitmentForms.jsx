import api from "../../services/api"
import toast from "react-hot-toast"
import { useState } from "react"
import { X } from "lucide-react"

import { candidateSources, toIndiaDateTimeInput } from "../../utils/recruitmentUtils"

import { toIndiaDateInput } from "../../utils/recruitmentUtils"

const fieldClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
const labelClass = "mb-1.5 block text-xs font-semibold text-slate-600"

export function Modal({ title, children, onClose, wide = false }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white shadow-2xl ${wide ? "max-w-3xl" : "max-w-xl"}`}
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <h2 className="text-lg font-bold text-slate-800">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </header>
        <div className="p-5">{children}</div>
      </section>
    </div>
  )
}

export function ConfirmDialog({ title, message, confirmLabel = "Confirm", danger = false, onCancel, onConfirm, busy = false }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
      <section role="alertdialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onCancel} disabled={busy} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${danger ? "bg-rose-600 hover:bg-rose-700" : "bg-blue-600 hover:bg-blue-700"}`}>
            {busy ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

function Field({ label, children, className = "" }) {
  return <label className={className}><span className={labelClass}>{label}</span>{children}</label>
}

function FormActions({ onClose, busy, submitLabel }) {
  return (
    <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
      <button type="button" disabled={busy} onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</button>
      <button type="submit" disabled={busy} className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
        {busy ? "Saving..." : submitLabel}
      </button>
    </div>
  )
}

export function JobForm({ initial, departments, managers, onSubmit, onClose, busy }) {
  const [values, setValues] = useState(() => ({
    title: initial?.title || "",
    department: initial?.department?._id || initial?.department || "",
    hiringManager: initial?.hiringManager?._id || initial?.hiringManager || "",
    description: initial?.description || "",
    requiredSkills: (initial?.requiredSkills || []).join(", "),
    minimumExperience: initial?.minimumExperience ?? 0,
    maximumExperience: initial?.maximumExperience ?? 0,
    minimumSalary: initial?.minimumSalary ?? 0,
    maximumSalary: initial?.maximumSalary ?? 0,
    location: initial?.location || "",
    workplace: initial?.workplace || "On-site",
    employmentType: initial?.employmentType || "Full Time",
    vacancies: initial?.vacancies || 1,
    applicationDeadline: initial?.applicationDeadline
      ? toIndiaDateInput(initial.applicationDeadline)
      : ""
  }))
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }))

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit({
          ...values,
          requiredSkills: values.requiredSkills.split(",").map((skill) => skill.trim()).filter(Boolean),
          minimumExperience: Number(values.minimumExperience),
          maximumExperience: Number(values.maximumExperience),
          minimumSalary: Number(values.minimumSalary),
          maximumSalary: Number(values.maximumSalary),
          vacancies: Number(values.vacancies)
        })
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Job title"><input className={fieldClass} required maxLength={120} value={values.title} onChange={(e) => set("title", e.target.value)} /></Field>
        <Field label="Department">
          <select className={fieldClass} required value={values.department} onChange={(e) => set("department", e.target.value)}>
            <option value="">Select department</option>
            {departments.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </select>
        </Field>
        <Field label="Hiring manager">
          <select className={fieldClass} required value={values.hiringManager} onChange={(e) => set("hiringManager", e.target.value)}>
            <option value="">Select manager</option>
            {managers.map((item) => <option key={item._id} value={item._id}>{item.name} · {item.department}</option>)}
          </select>
        </Field>
        <Field label="Application deadline"><input className={fieldClass} type="date" min={toIndiaDateInput(new Date())} required value={values.applicationDeadline} onChange={(e) => set("applicationDeadline", e.target.value)} /></Field>
        <Field label="Work location"><input className={fieldClass} required maxLength={120} value={values.location} onChange={(e) => set("location", e.target.value)} /></Field>
        <Field label="Workplace">
          <select className={fieldClass} value={values.workplace} onChange={(e) => set("workplace", e.target.value)}>
            {["Remote", "Hybrid", "On-site"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
        <Field label="Employment type">
          <select className={fieldClass} value={values.employmentType} onChange={(e) => set("employmentType", e.target.value)}>
            {["Full Time", "Part Time", "Internship", "Contract"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
        <Field label="Number of vacancies"><input className={fieldClass} type="number" min="1" max="1000" required value={values.vacancies} onChange={(e) => set("vacancies", e.target.value)} /></Field>
        <Field label="Minimum experience (years)"><input className={fieldClass} type="number" min="0" step="0.5" required value={values.minimumExperience} onChange={(e) => set("minimumExperience", e.target.value)} /></Field>
        <Field label="Maximum experience (years)"><input className={fieldClass} type="number" min="0" step="0.5" required value={values.maximumExperience} onChange={(e) => set("maximumExperience", e.target.value)} /></Field>
        <Field label="Minimum salary (INR / year)"><input className={fieldClass} type="number" min="0" value={values.minimumSalary} onChange={(e) => set("minimumSalary", e.target.value)} /></Field>
        <Field label="Maximum salary (INR / year)"><input className={fieldClass} type="number" min="0" value={values.maximumSalary} onChange={(e) => set("maximumSalary", e.target.value)} /></Field>
        <Field label="Required skills (comma separated)" className="sm:col-span-2"><input className={fieldClass} value={values.requiredSkills} onChange={(e) => set("requiredSkills", e.target.value)} /></Field>
        <Field label="Job description" className="sm:col-span-2"><textarea className={`${fieldClass} min-h-32`} required maxLength={12000} value={values.description} onChange={(e) => set("description", e.target.value)} /></Field>
      </div>
      <FormActions onClose={onClose} busy={busy} submitLabel={initial ? "Save changes" : "Create job"} />
    </form>
  )
}

export function CandidateForm({ initial, jobs, onSubmit, onClose, busy }) {
  const [values, setValues] = useState(() => ({
    name: initial?.candidate?.name || "",
    email: initial?.candidate?.email || "",
    phone: initial?.candidate?.phone || "",
    location: initial?.candidate?.location || "",
    currentCompany: initial?.candidate?.currentCompany || "",
    experience: initial?.candidate?.experience || 0,
    education: initial?.candidate?.education || "",
    skills: (initial?.candidate?.skills || []).join(", "),
    currentSalary: initial?.candidate?.currentSalary || 0,
    expectedSalary: initial?.candidate?.expectedSalary || 0,
    noticePeriod: initial?.candidate?.noticePeriod || "",
    linkedInUrl: initial?.candidate?.linkedInUrl || "",
    portfolioUrl: initial?.candidate?.portfolioUrl || "",
    job: initial?.job?._id || "",
    source: initial?.source || "LinkedIn",
    notes: initial?.notes || ""
  }))
  const [resume, setResume] = useState(null)
  const [preview, setPreview] = useState()
  const [parsing, setParsing] = useState(false)
  async function parse(aliases=false) {
    setParsing(true)
    const form = new FormData()
    form.append("resume", resume)
    form.append("job", values.job)
    if(aliases)form.append("aliases","true")
    try {
      setPreview((await api.post("/recruitment/parse",form)).data)
    } catch (error) {
      toast.error(error.response?.data?.message || "Cannot parse this resume")
    } finally { setParsing(false) }
  }
  const [photo, setPhoto] = useState(null)
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }))

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (preview && !window.confirm("Confirm that you reviewed the source and all candidate fields before saving.")) return
        const formData = new FormData()
        Object.entries(values).forEach(([key, value]) => formData.append(key, value))
        formData.set("skills", values.skills)
        if (resume) formData.append("resume", resume)
        onSubmit({ formData, photo })
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {!initial && (
          <Field label="Applied job" className="sm:col-span-2">
            <select className={fieldClass} required disabled={parsing} value={values.job} onChange={(e) => {setPreview(null);set("job", e.target.value)}}>
              <option value="">Select open position</option>
              {jobs.map((job) => <option key={job._id} value={job._id}>{job.jobId} · {job.title}</option>)}
            </select>
          </Field>
        )}
        <Field label="Candidate name"><input className={fieldClass} required maxLength={100} value={values.name} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Email"><input className={fieldClass} required type="email" value={values.email} onChange={(e) => set("email", e.target.value)} /></Field>
        <Field label="Phone"><input className={fieldClass} required type="tel" value={values.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
        <Field label="Current location"><input className={fieldClass} value={values.location} onChange={(e) => set("location", e.target.value)} /></Field>
        <Field label="Current company"><input className={fieldClass} value={values.currentCompany} onChange={(e) => set("currentCompany", e.target.value)} /></Field>
        <Field label="Experience (years)"><input className={fieldClass} type="number" min="0" max="60" step="0.5" value={values.experience} onChange={(e) => set("experience", e.target.value)} /></Field>
        <Field label="Current salary (INR / year)"><input className={fieldClass} type="number" min="0" value={values.currentSalary} onChange={(e) => set("currentSalary", e.target.value)} /></Field>
        <Field label="Expected salary (INR / year)"><input className={fieldClass} type="number" min="0" value={values.expectedSalary} onChange={(e) => set("expectedSalary", e.target.value)} /></Field>
        <Field label="Notice period"><input className={fieldClass} value={values.noticePeriod} onChange={(e) => set("noticePeriod", e.target.value)} /></Field>
        <Field label="Education"><input className={fieldClass} value={values.education} onChange={(e) => set("education", e.target.value)} /></Field>
        <Field label="Candidate source">
          <select className={fieldClass} value={values.source} onChange={(e) => set("source", e.target.value)}>
            {candidateSources.map((source) => <option key={source}>{source}</option>)}
          </select>
        </Field>
        <Field label="Skills (comma separated)" className="sm:col-span-2"><input className={fieldClass} value={values.skills} onChange={(e) => set("skills", e.target.value)} /></Field>
        <Field label="LinkedIn URL"><input className={fieldClass} type="url" value={values.linkedInUrl} onChange={(e) => set("linkedInUrl", e.target.value)} /></Field>
        <Field label="Portfolio URL"><input className={fieldClass} type="url" value={values.portfolioUrl} onChange={(e) => set("portfolioUrl", e.target.value)} /></Field>
        <Field label="Resume (PDF, DOC, DOCX · max 5 MB)" className="sm:col-span-2">
          <input className={fieldClass} type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" disabled={parsing} onChange={(e) => { setPreview(null); setResume(e.target.files?.[0] || null) }} />
        </Field>
        {resume && <section className="space-y-3 rounded-xl border p-4 text-sm sm:col-span-2">
          <button type="button" className="text-blue-600 font-bold" disabled={parsing} onClick={()=>parse()}>{parsing?"Reading…":"Review local PDF / DOCX extraction"}</button>
          {preview && <>
            <strong className="block">{preview.mode}</strong>
            {preview.aiAvailable && <button type="button" disabled={parsing} className="underline" onClick={()=>{
              if(window.confirm("Send recognized job skill names to the configured AI provider for alternative spellings? The résumé stays on this server."))parse(true)
            }}>Check alternate spellings with AI</button>}
            {preview.suggestions?.map((s,i)=><p key={i}>Possible spelling for {s.skill} · {s.alias} · {s.excerpt}</p>)}
            {preview.mode?.startsWith("AI") && !preview.suggestions?.length && <p>No alternate spellings found in this file.</p>}
            <p>Check the original file. Unmatched terms may still appear under different wording.</p>
            {Object.entries(preview.evidence).map(([field,line])=><div key={field} className="break-words">
              <strong>{field}</strong> · {line} <button type="button" className="text-blue-600 underline" onClick={()=>set(field,preview.fields[field])}>Use suggestion</button>
            </div>)}
            {Object.entries(preview.sections || {}).map(([title,lines])=>lines.length>0 && <details className="break-words" key={title}>
              <summary className="capitalize cursor-pointer">{title} · source excerpts</summary>
              {lines.map((line,i)=><p key={i}>{line}</p>)}
            </details>)}
            {preview.supporting.filter(line=>/^20[0-9]{2}/.test(line)).map((line,i)=><p key={i}>{line}</p>)}
            <p>Local text extraction · Review each mention before saving. A match does not establish proficiency.</p>
            {preview.matches?.map(({skill, excerpt}, index) => <p key={index}><strong>{skill}</strong> · {excerpt}</p>)}
            <p>Job terms without exact matches · {preview.missing.join(", ")||"None to display"}</p>
          </>}
        </section>}
        <Field label="Candidate photo (JPG, PNG, WEBP · max 2 MB)" className="sm:col-span-2">
          <input className={fieldClass} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
        </Field>
        <Field label="Internal notes" className="sm:col-span-2"><textarea className={`${fieldClass} min-h-20`} maxLength={5000} value={values.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
      </div>
      <FormActions onClose={onClose} busy={busy} submitLabel={initial ? "Save candidate" : "Add candidate"} />
    </form>
  )
}

export function InterviewForm({ applications, interviewers, onSubmit, onClose, busy }) {
  const [values, setValues] = useState({
    applicationId: "",
    startsAt: toIndiaDateTimeInput(new Date(Date.now() + 86400000)),
    durationMinutes: 60,
    interviewers: [],
    round: "Technical Round",
    mode: "Online",
    meetingLink: "",
    location: "",
    notes: ""
  })
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }))

  return (
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault()
      onSubmit({
        ...values,
        startsAt: `${values.startsAt}:00+05:30`,
        durationMinutes: Number(values.durationMinutes)
      })
    }}>
      <Field label="Candidate and position">
        <select className={fieldClass} required value={values.applicationId} onChange={(e) => set("applicationId", e.target.value)}>
          <option value="">Select candidate</option>
          {applications.filter((item) => !["Hired", "Rejected"].includes(item.status)).map((item) => (
            <option key={item._id} value={item._id}>{item.candidate?.name} · {item.job?.title}</option>
          ))}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date and time (Asia/Kolkata)"><input className={fieldClass} type="datetime-local" required value={values.startsAt} onChange={(e) => set("startsAt", e.target.value)} /></Field>
        <Field label="Duration">
          <select className={fieldClass} value={values.durationMinutes} onChange={(e) => set("durationMinutes", e.target.value)}>
            {[30, 45, 60, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
          </select>
        </Field>
        <Field label="Round">
          <select className={fieldClass} value={values.round} onChange={(e) => set("round", e.target.value)}>
            {["Technical Round", "HR Round", "Managerial Round"].map((round) => <option key={round}>{round}</option>)}
          </select>
        </Field>
        <Field label="Mode">
          <select className={fieldClass} value={values.mode} onChange={(e) => set("mode", e.target.value)}>
            {["Online", "Offline"].map((mode) => <option key={mode}>{mode}</option>)}
          </select>
        </Field>
        {values.mode === "Online" ? (
          <Field label="Meeting link" className="sm:col-span-2"><input className={fieldClass} type="url" value={values.meetingLink} onChange={(e) => set("meetingLink", e.target.value)} /></Field>
        ) : (
          <Field label="Interview location" className="sm:col-span-2"><input className={fieldClass} value={values.location} onChange={(e) => set("location", e.target.value)} /></Field>
        )}
        <Field label="Interviewers" className="sm:col-span-2">
          <select className={`${fieldClass} min-h-24`} multiple required value={values.interviewers} onChange={(e) => set("interviewers", [...e.target.selectedOptions].map((option) => option.value))}>
            {interviewers.map((item) => <option key={item._id} value={item._id}>{item.name} · {item.role}</option>)}
          </select>
          <span className="mt-1 block text-[11px] text-slate-400">Use Ctrl/Cmd to select more than one interviewer.</span>
        </Field>
        <Field label="Interview notes" className="sm:col-span-2"><textarea className={`${fieldClass} min-h-20`} maxLength={3000} value={values.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
      </div>
      <FormActions onClose={onClose} busy={busy} submitLabel="Schedule interview" />
    </form>
  )
}

export function OfferForm({ applications, departments, managers, onSubmit, onClose, busy }) {
  const eligible = applications.filter((item) => ["Shortlisted", "Interview", "HR Discussion"].includes(item.status))
  const [values, setValues] = useState({
    applicationId: "",
    designation: "",
    department: "",
    joiningDate: "",
    salary: "",
    salaryStructure: "",
    reportingManager: "",
    expiresAt: ""
  })
  const set = (key, value) => setValues((current) => ({ ...current, [key]: value }))
  return (
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault()
      onSubmit(values)
    }}>
      <Field label="Candidate and position">
        <select className={fieldClass} required value={values.applicationId} onChange={(e) => {
          const application = eligible.find((item) => item._id === e.target.value)
          setValues((current) => ({
            ...current,
            applicationId: e.target.value,
            designation: application?.job?.title || "",
            department: application?.job?.department?._id || ""
          }))
        }}>
          <option value="">Select shortlisted candidate</option>
          {eligible.map((item) => <option key={item._id} value={item._id}>{item.candidate?.name} · {item.job?.title}</option>)}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Offered designation"><input className={fieldClass} required value={values.designation} onChange={(e) => set("designation", e.target.value)} /></Field>
        <Field label="Department">
          <select className={fieldClass} required value={values.department} onChange={(e) => set("department", e.target.value)}>
            <option value="">Select department</option>
            {departments.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </select>
        </Field>
        <Field label="Annual salary (INR)"><input className={fieldClass} type="number" min="1" required value={values.salary} onChange={(e) => set("salary", e.target.value)} /></Field>
        <Field label="Joining date"><input className={fieldClass} type="date" required value={values.joiningDate} onChange={(e) => set("joiningDate", e.target.value)} /></Field>
        <Field label="Offer expiry date"><input className={fieldClass} type="date" required value={values.expiresAt} onChange={(e) => set("expiresAt", e.target.value)} /></Field>
        <Field label="Reporting manager">
          <select className={fieldClass} required value={values.reportingManager} onChange={(e) => set("reportingManager", e.target.value)}>
            <option value="">Select manager</option>
            {managers.map((item) => <option key={item._id} value={item._id}>{item.name} · {item.department}</option>)}
          </select>
        </Field>
        <Field label="Salary structure / components" className="sm:col-span-2"><textarea className={`${fieldClass} min-h-24`} maxLength={3000} value={values.salaryStructure} onChange={(e) => set("salaryStructure", e.target.value)} /></Field>
      </div>
      <FormActions onClose={onClose} busy={busy} submitLabel="Create offer" />
    </form>
  )
}

export function FeedbackForm({ onSubmit, onCancel, busy }) {
  const [feedback, setFeedback] = useState("")
  const [rating, setRating] = useState("5")
  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      onSubmit({ feedback, rating: Number(rating) })
    }} className="space-y-3">
      <Field label="Feedback"><textarea className={`${fieldClass} min-h-28`} required maxLength={5000} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Field>
      <Field label="Rating">
        <select className={fieldClass} value={rating} onChange={(e) => setRating(e.target.value)}>
          {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
        </select>
      </Field>
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button>
        <button type="submit" disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving..." : "Submit feedback"}</button>
      </div>
    </form>
  )
}
