export const taskStatuses = [
  "To Do",
  "In Progress",
  "In Review",
  "Completed"
]

export const taskPriorities = [
  "Low",
  "Medium",
  "High",
  "Urgent"
]

export const statusColors = {
  "To Do": "#64748B",
  "In Progress": "#2563EB",
  "In Review": "#9333EA",
  "Completed": "#10B981"
}

export const priorityColors = {
  Low: "bg-emerald-100 text-emerald-700",
  Medium: "bg-blue-100 text-blue-700",
  High: "bg-orange-100 text-orange-700",
  Urgent: "bg-rose-100 text-rose-700"
}

export function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase()
}

export function formatTaskDate(date) {
  if (!date) return "-"

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  })
}

export function getDateInput(date) {
  if (!date) return ""

  return new Date(
    new Date(date).getTime() + 19800000
  )
    .toISOString()
    .slice(0, 10)
}

export function getDeadline(task) {
  if (task.status === "Completed") {
    return "Completed"
  }

  const today = getDateInput(new Date())

  const due = getDateInput(task.dueDate)

  const difference =
    new Date(due) - new Date(today)

  const days = Math.round(
    difference / (1000 * 60 * 60 * 24)
  )

  if (days < 0) {
    return `${Math.abs(days)} days overdue`
  }

  if (days === 0) return "Due Today"

  if (days === 1) return "Due Tomorrow"

  return `${days} days left`
}