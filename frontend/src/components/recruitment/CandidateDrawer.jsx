import { useEffect, useState } from "react"
import {
  Download,
  ExternalLink,
  FileText,
  History,
  MessageSquare,
  Pencil,
  Send,
  X
} from "lucide-react"
import toast from "react-hot-toast"

import api from "../../services/api"
import { formatCandidateName, formatIndiaDate, formatIndiaDateTime, statusClass } from "../../utils/recruitmentUtils"

function Section({ title, children }) {
  return (
    <section className="border-b border-slate-100 py-5 last:border-0">
      <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">{title}</h3>
      {children}
    </section>
  )
}

function Detail({ label, value }) {
  return (
    <div>
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-700">{value || "—"}</p>
    </div>
  )
}

export default function CandidateDrawer({ applicationId, user, onClose, onEdit, onRefresh }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)
  const [reload, setReload] = useState(0)
  const canEdit = ["Admin", "HR"].includes(user?.role)
  const manager = user?.role === "Manager"

  useEffect(() => {
    let active = true
    async function load() {
      try {
        setLoading(true)
        const response = await api.get(`/recruitment/candidates/${applicationId}`)
        if (active) setData(response.data)
      } catch (error) {
        if (active) toast.error(error.response?.data?.message || "Unable to load candidate details")
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [applicationId, reload])

  async function downloadResume() {
    try {
      const response = await api.get(`/recruitment/candidates/${applicationId}/resume`, {
        responseType: "blob"
      })
      const url = URL.createObjectURL(response.data)
      const anchor = document.createElement("a")
      anchor.href = url
      anchor.download = data.application.candidate.resume?.filename || "candidate-resume"
      anchor.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error(error.response?.data?.message || "Resume is unavailable")
    }
  }

  async function addComment(event) {
    event.preventDefault()
    if (!message.trim()) return
    try {
      setSaving(true)
      await api.post(`/recruitment/candidates/${applicationId}/comments`, { message })
      setMessage("")
      setReload((value) => value + 1)
      onRefresh()
      toast.success("Comment added")
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to add comment")
    } finally {
      setSaving(false)
    }
  }

  async function saveNotes(event) {
    event.preventDefault()
    try {
      setSaving(true)
      await api.put(`/recruitment/candidates/${applicationId}/notes`, {
        notes: data.application.notes || ""
      })
      toast.success("Internal notes saved")
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save notes")
    } finally {
      setSaving(false)
    }
  }

  const application = data?.application
  const candidate = application?.candidate

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-slate-950/40" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <aside className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl" role="dialog" aria-modal="true" aria-label="Candidate details">
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <FileText size={20} className="text-blue-600" />
            <div>
              <p className="text-sm font-bold text-slate-800">Candidate profile</p>
              <p className="text-xs text-slate-400">{candidate?.candidateId || "Recruitment application"}</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close candidate details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
        </header>

        {loading ? (
          <div className="space-y-4 p-6">
            <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : !application ? (
          <div className="p-8 text-center text-sm text-slate-500">Candidate details could not be loaded.</div>
        ) : (
          <div className="flex-1 overflow-y-auto px-5 pb-8">
            <section className="flex flex-wrap items-center justify-between gap-4 py-5">
              <div className="flex items-center gap-4">
                {candidate.photo ? (
                  <img src={candidate.photo} alt="" className="h-14 w-14 rounded-2xl object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-lg font-bold text-blue-700">
                    {formatCandidateName(candidate.name)}
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{candidate.name}</h2>
                  <p className="text-sm text-slate-500">{application.job?.title} · {application.job?.department?.name}</p>
                  <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(application.status)}`}>
                    {application.status}
                  </span>
                </div>
              </div>
              {canEdit && (
                <button onClick={() => onEdit(application)} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  <Pencil size={14} /> Edit profile
                </button>
              )}
            </section>

            <Section title="Contact and application">
              <div className="grid gap-4 sm:grid-cols-2">
                <Detail label="Email" value={candidate.email} />
                <Detail label="Phone" value={candidate.phone} />
                <Detail label="Current location" value={candidate.location} />
                <Detail label="Source" value={application.source} />
                <Detail label="Current company" value={candidate.currentCompany} />
                <Detail label="Applied on" value={formatIndiaDate(application.applicationDate)} />
                <Detail label="Experience" value={`${candidate.experience || 0} years`} />
                <Detail label="Education" value={candidate.education} />
                <Detail label="Current salary" value={candidate.currentSalary ? `₹${Number(candidate.currentSalary).toLocaleString("en-IN")}` : "—"} />
                <Detail label="Expected salary" value={candidate.expectedSalary ? `₹${Number(candidate.expectedSalary).toLocaleString("en-IN")}` : "—"} />
                <Detail label="Notice period" value={candidate.noticePeriod} />
                <Detail label="Position" value={`${application.job?.jobId || ""} ${application.job?.title || ""}`} />
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                {candidate.linkedInUrl && <a className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700" href={candidate.linkedInUrl} target="_blank" rel="noreferrer">LinkedIn <ExternalLink size={12} /></a>}
                {candidate.portfolioUrl && <a className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700" href={candidate.portfolioUrl} target="_blank" rel="noreferrer">Portfolio <ExternalLink size={12} /></a>}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {(candidate.skills || []).map((skill) => <span key={skill} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">{skill}</span>)}
              </div>
              {candidate.resume?.filename && (
                <button onClick={downloadResume} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                  <Download size={15} /> Download resume · {candidate.resume.filename}
                </button>
              )}
            </Section>

            {canEdit && (
              <Section title="Internal notes">
                <form onSubmit={saveNotes}>
                  <textarea
                    className="min-h-24 w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-700 outline-none focus:border-blue-500"
                    maxLength={5000}
                    value={application.notes || ""}
                    onChange={(event) => setData((current) => ({
                      ...current,
                      application: { ...current.application, notes: event.target.value }
                    }))}
                    aria-label="Internal candidate notes"
                  />
                  <button disabled={saving} className="mt-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">Save notes</button>
                </form>
              </Section>
            )}

            <Section title="Interviews">
              {!data.interviews?.length ? (
                <p className="text-sm text-slate-400">No interviews scheduled.</p>
              ) : (
                <div className="space-y-3">
                  {data.interviews.map((interview) => (
                    <div key={interview._id} className="rounded-xl border border-slate-100 p-3">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{interview.round}</p>
                          <p className="mt-1 text-xs text-slate-500">{formatIndiaDateTime(interview.startsAt)} · {interview.durationMinutes} min</p>
                        </div>
                        <span className={`h-fit rounded-full px-2 py-1 text-[10px] font-semibold ${statusClass(interview.status)}`}>{interview.status}</span>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">Interviewers: {interview.interviewers?.map((item) => item.name).join(", ")}</p>
                      {interview.feedback && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{interview.feedback} <span className="text-slate-400">· {interview.rating}/5</span></p>}
                    </div>
                  ))}
                </div>
              )}
            </Section>

            {data.offer && (
              <Section title="Offer summary">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Detail label="Designation" value={data.offer.designation} />
                  <Detail label="Offer status" value={data.offer.status} />
                  <Detail label="Annual salary" value={`₹${Number(data.offer.salary).toLocaleString("en-IN")}`} />
                  <Detail label="Joining date" value={formatIndiaDate(data.offer.joiningDate)} />
                </div>
              </Section>
            )}

            <Section title="Status history">
              <div className="space-y-3">
                {[...(application.statusHistory || [])].reverse().map((entry, index) => (
                  <div key={`${entry._id || entry.status}-${index}`} className="flex gap-3">
                    <History size={15} className="mt-0.5 shrink-0 text-blue-500" />
                    <div>
                      <p className="text-xs font-semibold text-slate-700">{entry.status}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{formatIndiaDateTime(entry.changedAt)} · {entry.changedBy?.name || "Recruitment team"}</p>
                      {entry.note && <p className="mt-1 text-xs text-slate-500">{entry.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            {manager && (
              <Section title="Internal comments">
                <div className="space-y-3">
                  {(application.comments || []).map((comment, index) => (
                    <div key={`${comment._id || comment.createdAt}-${index}`} className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs font-semibold text-slate-700">{comment.user?.name || "Recruitment team"}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{comment.message}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{formatIndiaDateTime(comment.createdAt)}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={addComment} className="mt-3 flex gap-2">
                  <input value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} placeholder="Add an internal comment..." className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                  <button disabled={saving || !message.trim()} aria-label="Send internal comment" className="rounded-xl bg-blue-600 px-3 text-white disabled:opacity-50"><Send size={16} /></button>
                </form>
              </Section>
            )}
            {!manager && (
              <Section title="Internal comments">
                <div className="space-y-3">
                  {(application.comments || []).map((comment, index) => (
                    <div key={`${comment._id || comment.createdAt}-${index}`} className="rounded-xl bg-slate-50 p-3">
                      <p className="text-xs font-semibold text-slate-700">{comment.user?.name || "Recruitment team"}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{comment.message}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{formatIndiaDateTime(comment.createdAt)}</p>
                    </div>
                  ))}
                </div>
                {canEdit && (
                  <form onSubmit={addComment} className="mt-3 flex gap-2">
                    <input value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} placeholder="Add an internal comment..." className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
                    <button disabled={saving || !message.trim()} aria-label="Send internal comment" className="rounded-xl bg-blue-600 px-3 text-white disabled:opacity-50"><MessageSquare size={16} /></button>
                  </form>
                )}
              </Section>
            )}
          </div>
        )}
      </aside>
    </div>
  )
}
