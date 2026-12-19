import { useEffect, useState } from "react"

import {
  X,
  CalendarDays,
  MessageSquare,
  Send,
  History,
  Pencil,
  Trash2,
  User,
  Flag,
  Save,
  ClipboardList
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../../services/api"

import {
  taskStatuses,
  priorityColors,
  formatTaskDate,
  getInitials,
  getDeadline
} from "../../utils/taskutils"

function TaskDetails({
  taskId,
  user,
  darkMode,
  onClose,
  onEdit,
  onRefresh
}) {
  const [task, setTask] = useState(null)

  const [loading, setLoading] = useState(true)

  const [saving, setSaving] = useState(false)

  const [comment, setComment] = useState("")

  const [status, setStatus] = useState("")

  const [progress, setProgress] = useState(0)

  const [activeTab, setActiveTab] = useState("comments")

  const [confirmDelete, setConfirmDelete] = useState(false)

  const [error, setError] = useState("")

  const [reload, setReload] = useState(0)

  const canDelete = ["Admin", "HR"].includes(user?.role)

  const canEdit =
    canDelete ||
    (
      user?.role === "Manager" &&
      user?.department &&
      user.department !== "Unassigned" &&
      user.department === task?.department
    )

  useEffect(() => {
    let active = true

    async function loadTask() {
      try {
        setLoading(true)
        setError("")

        const response = await api.get(
          `/tasks/${taskId}`
        )

        if (!active) return

        const data = response.data.task

        setTask(data)
        setStatus(data.status)
        setProgress(data.progress)
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load task"
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadTask()

    return () => {
      active = false
    }
  }, [taskId, reload])

  function refreshDetails() {
    setReload((previous) => previous + 1)
  }

  function changeStatus(value) {
    setStatus(value)

    if (value === "To Do") {
      setProgress(0)
    }

    if (value === "In Progress") {
      setProgress(25)
    }

    if (value === "In Review") {
      setProgress(90)
    }

    if (value === "Completed") {
      setProgress(100)
    }
  }

  async function updateProgress() {
    if (saving) return

    try {
      setSaving(true)

      await api.patch(`/tasks/${taskId}/status`, {
        status,
        progress: Number(progress)
      })

      toast.success("Task progress updated")

      refreshDetails()

      onRefresh()
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        "Unable to update progress"
      )
    } finally {
      setSaving(false)
    }
  }

  async function addComment(e) {
    e.preventDefault()

    if (!comment.trim() || saving) return

    try {
      setSaving(true)

      await api.post(`/tasks/${taskId}/comments`, {
        message: comment.trim()
      })

      setComment("")

      toast.success("Comment added")

      refreshDetails()

      onRefresh()
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        "Unable to add comment"
      )
    } finally {
      setSaving(false)
    }
  }

  async function deleteTask() {
    if (saving) return

    try {
      setSaving(true)

      await api.delete(`/tasks/${taskId}`)

      toast.success("Task deleted successfully")

      onRefresh()

      onClose()
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        "Unable to delete task"
      )
    } finally {
      setSaving(false)
    }
  }

  function formatTime(date) {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata"
    })
  }

  const inputStyle = `w-full border rounded-xl px-4 py-3
    outline-none focus:ring-2 focus:ring-blue-500
    ${
      darkMode
        ? "bg-slate-800 border-slate-600 text-white"
        : "bg-white border-slate-200 text-slate-800"
    }`

  const panelStyle = `rounded-2xl p-5
    ${darkMode ? "bg-slate-800" : "bg-slate-50"}`

  return (
    <div className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Task details"
        className={`w-full max-w-4xl max-h-[92vh]
        overflow-y-auto rounded-3xl shadow-2xl
        ${
          darkMode
            ? "bg-[#152238] text-white"
            : "bg-white text-slate-800"
        }`}
      >
        <div className="sticky top-0 z-10 bg-gradient-to-r from-[#002B5B] to-blue-600 p-6 text-white flex justify-between items-center">
          <div className="flex gap-3 items-center">
            <ClipboardList size={27} />

            <div>
              <h2 className="font-bold text-xl">
                Task Details
              </h2>

              <p className="text-xs text-blue-200">
                {task?.taskId}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={saving}
            aria-label="Close task"
            className="p-2 rounded-xl bg-white/15"
          >
            <X size={22} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : error || !task ? (
          <div className="text-center py-16">
            <p className="text-red-500">{error}</p>

            <button
              onClick={refreshDetails}
              className="text-blue-500 mt-3"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-6">

            <div className="flex flex-wrap justify-between gap-4">
              <div>
                <span
                  className={`inline-flex items-center gap-1
                  px-3 py-1 rounded-lg text-xs font-semibold
                  ${priorityColors[task.priority]}`}
                >
                  <Flag size={13} />
                  {task.priority} Priority
                </span>

                <h2 className="text-2xl font-bold mt-3 break-words">
                  {task.title}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {canEdit && (
                  <button
                    disabled={saving}
                    onClick={() => onEdit(task)}
                    className="flex gap-2 items-center bg-blue-100
                    text-blue-700 px-4 py-2.5 rounded-xl text-sm"
                  >
                    <Pencil size={16} />
                    Edit
                  </button>
                )}

                {canDelete && (
                  <button
                    disabled={saving}
                    onClick={() => setConfirmDelete(true)}
                    className="flex gap-2 items-center bg-red-100
                    text-red-600 px-4 py-2.5 rounded-xl text-sm"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                )}
              </div>
            </div>

            {confirmDelete && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
                <p className="font-semibold text-red-700">
                  Are you sure you want to delete this task?
                </p>

                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => setConfirmDelete(false)}
                    disabled={saving}
                    className="px-4 py-2 bg-white text-slate-700 rounded-xl"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={deleteTask}
                    disabled={saving}
                    className="px-4 py-2 bg-red-600 text-white rounded-xl"
                  >
                    {saving ? "Deleting..." : "Confirm Delete"}
                  </button>
                </div>
              </div>
            )}

            <div>
              <h3 className="font-semibold mb-2">
                Description
              </h3>

              <p className="text-sm leading-7 opacity-70 whitespace-pre-wrap break-words">
                {task.description || "No description available"}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className={panelStyle}>
                <p className="flex gap-2 items-center text-xs opacity-60 mb-3">
                  <User size={16} />
                  Assigned To
                </p>

                <div className="flex items-center gap-3">
                  {task.assignedTo?.profilePhoto ? (
                    <img
                      src={task.assignedTo.profilePhoto}
                      alt={task.assignedTo.name}
                      className="w-11 h-11 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                      {getInitials(task.assignedTo?.name)}
                    </div>
                  )}

                  <div>
                    <p className="font-semibold">
                      {task.assignedTo?.name || "-"}
                    </p>

                    <p className="text-xs opacity-60">
                      {task.assignedTo?.employeeId}
                    </p>
                  </div>
                </div>
              </div>

              <div className={panelStyle}>
                <p className="flex gap-2 items-center text-xs opacity-60 mb-3">
                  <User size={16} />
                  Assigned By
                </p>

                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-violet-600 text-white flex items-center justify-center font-bold">
                    {getInitials(task.assignedBy?.name)}
                  </div>

                  <div>
                    <p className="font-semibold">
                      {task.assignedBy?.name || "-"}
                    </p>

                    <p className="text-xs opacity-60">
                      {task.assignedBy?.employeeId}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className={panelStyle}>
                <CalendarDays
                  size={20}
                  className="text-blue-500 mb-2"
                />

                <p className="text-xs opacity-60">
                  Start Date
                </p>

                <p className="font-semibold mt-1">
                  {formatTaskDate(task.startDate)}
                </p>
              </div>

              <div className={panelStyle}>
                <CalendarDays
                  size={20}
                  className="text-orange-500 mb-2"
                />

                <p className="text-xs opacity-60">
                  Due Date
                </p>

                <p className="font-semibold mt-1">
                  {formatTaskDate(task.dueDate)}
                </p>
              </div>

              <div className={panelStyle}>
                <CalendarDays
                  size={20}
                  className="text-violet-500 mb-2"
                />

                <p className="text-xs opacity-60">
                  Deadline
                </p>

                <p
                  className={`font-semibold mt-1 ${
                    task.status !== "Completed" &&
                    new Date(task.dueDate) < new Date()
                      ? "text-red-500"
                      : "text-emerald-500"
                  }`}
                >
                  {getDeadline(task)}
                </p>
              </div>
            </div>

            <div className={panelStyle}>
              <h3 className="font-bold text-lg mb-5">
                Task Progress
              </h3>

              <select
                value={status}
                onChange={(e) => changeStatus(e.target.value)}
                className={inputStyle}
                disabled={saving}
              >
                {taskStatuses.map((item) => (
                  <option key={item}>
                    {item}
                  </option>
                ))}
              </select>

              <div className="flex justify-between mt-5 mb-3">
                <p className="text-sm font-medium">
                  Completion
                </p>

                <span className="font-bold text-blue-500">
                  {progress}%
                </span>
              </div>

              <input
                type="range"
                min="0"
                max={
                  status === "Completed" ? 100 : 99
                }
                value={progress}
                onChange={(e) =>
                  setProgress(Number(e.target.value))
                }
                disabled={
                  saving ||
                  status === "To Do" ||
                  status === "Completed"
                }
                className="w-full accent-blue-600 cursor-pointer"
              />

              <button
                onClick={updateProgress}
                disabled={saving}
                className="mt-5 flex items-center gap-2
                px-5 py-3 bg-blue-600 hover:bg-blue-700
                text-white rounded-xl font-semibold
                disabled:opacity-50"
              >
                <Save size={17} />

                {saving ? "Saving..." : "Save Progress"}
              </button>
            </div>

            <div className="flex gap-3 flex-wrap">
              <button
                onClick={() => setActiveTab("comments")}
                className={`flex items-center gap-2
                rounded-xl px-4 py-3 text-sm font-semibold
                ${
                  activeTab === "comments"
                    ? "bg-blue-600 text-white"
                    : "border border-slate-300"
                }`}
              >
                <MessageSquare size={17} />

                Comments ({task.comments?.length || 0})
              </button>

              <button
                onClick={() => setActiveTab("activity")}
                className={`flex items-center gap-2
                rounded-xl px-4 py-3 text-sm font-semibold
                ${
                  activeTab === "activity"
                    ? "bg-blue-600 text-white"
                    : "border border-slate-300"
                }`}
              >
                <History size={17} />

                Activity Timeline
              </button>
            </div>

            {activeTab === "comments" ? (
              <div className="space-y-5">
                <form
                  onSubmit={addComment}
                  className="flex gap-3"
                >
                  <input
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Write a comment..."
                    maxLength={2000}
                    className={inputStyle}
                    required
                  />

                  <button
                    type="submit"
                    disabled={saving || !comment.trim()}
                    aria-label="Send comment"
                    className="bg-blue-600 text-white rounded-xl
                    px-5 disabled:opacity-50"
                  >
                    <Send size={20} />
                  </button>
                </form>

                {task.comments?.map((item) => (
                  <div
                    key={item._id}
                    className="flex gap-3"
                  >
                    <div className="w-10 h-10 rounded-full shrink-0
                    bg-violet-100 text-violet-700 font-bold
                    flex items-center justify-center">
                      {getInitials(item.user?.name)}
                    </div>

                    <div className={`flex-1 min-w-0 ${panelStyle}`}>
                      <div className="flex flex-wrap gap-2 justify-between">
                        <p className="font-semibold text-sm">
                          {item.user?.name || "Former Employee"}
                        </p>

                        <p className="text-xs opacity-50">
                          {formatTime(item.createdAt)}
                        </p>
                      </div>

                      <p className="text-sm mt-2 break-words whitespace-pre-wrap">
                        {item.message}
                      </p>
                    </div>
                  </div>
                ))}

                {!task.comments?.length && (
                  <p className="text-center py-8 opacity-60">
                    No comments yet
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-5 pl-3">
                {[...(task.activities || [])]
                  .reverse()
                  .map((item) => (
                    <div
                      key={item._id}
                      className="relative border-l-2
                      border-blue-300 pl-6 pb-4"
                    >
                      <div className="absolute -left-[7px] top-1
                      bg-blue-600 w-3 h-3 rounded-full" />

                      <h4 className="font-semibold text-sm">
                        {item.performedBy?.name || "System"}
                      </h4>

                      <p className="text-sm opacity-70 mt-1 break-words">
                        {item.action}
                      </p>

                      <p className="text-xs opacity-50 mt-2">
                        {formatTime(item.timestamp)}
                      </p>
                    </div>
                  ))}
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  )
}

export default TaskDetails