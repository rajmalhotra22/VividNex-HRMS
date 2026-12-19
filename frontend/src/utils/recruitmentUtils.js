export const candidateStages = [
  "Applied",
  "Screening",
  "Shortlisted",
  "Interview",
  "HR Discussion",
  "Offer Released",
  "Hired",
  "Rejected"
]

export const candidateSources = [
  "LinkedIn",
  "Referral",
  "Careers Page",
  "Job Board",
  "Agency",
  "Other"
]

export function formatIndiaDate(value, options = {}) {
  if (!value) return "-"
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
    ...options
  })
}

export function formatIndiaDateTime(value) {
  if (!value) return "-"
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata"
  })
}

export function toIndiaDateInput(value) {
  if (!value) return ""
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date(value))
  const part = Object.fromEntries(parts.map(({ type, value: item }) => [type, item]))
  return `${part.year}-${part.month}-${part.day}`
}

export function toIndiaDateTimeInput(value = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date(value))
  const part = Object.fromEntries(parts.map(({ type, value: item }) => [type, item]))
  return `${part.year}-${part.month}-${part.day}T${part.hour}:${part.minute}`
}

export function fromIndiaDateTimeInput(value) {
  return new Date(`${value}:00+05:30`).toISOString()
}

export function formatCandidateName(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
}

export function statusClass(status) {
  const colors = {
    Applied: "bg-slate-100 text-slate-700",
    Screening: "bg-cyan-100 text-cyan-800",
    Shortlisted: "bg-blue-100 text-blue-800",
    Interview: "bg-violet-100 text-violet-800",
    "HR Discussion": "bg-indigo-100 text-indigo-800",
    "Offer Released": "bg-amber-100 text-amber-800",
    Hired: "bg-emerald-100 text-emerald-800",
    Rejected: "bg-rose-100 text-rose-800",
    Open: "bg-emerald-100 text-emerald-800",
    "Pending Approval": "bg-amber-100 text-amber-800",
    Draft: "bg-slate-100 text-slate-700",
    Closed: "bg-orange-100 text-orange-800",
    Archived: "bg-slate-200 text-slate-600",
    Scheduled: "bg-blue-100 text-blue-800",
    Completed: "bg-emerald-100 text-emerald-800",
    Cancelled: "bg-rose-100 text-rose-800",
    Approved: "bg-emerald-100 text-emerald-800",
    Accepted: "bg-emerald-100 text-emerald-800",
    Declined: "bg-rose-100 text-rose-800",
    Expired: "bg-slate-200 text-slate-600",
    Converted: "bg-indigo-100 text-indigo-800"
  }
  return colors[status] || "bg-slate-100 text-slate-700"
}
