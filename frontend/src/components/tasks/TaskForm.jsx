import { useState } from "react"

import {
  X,
  ClipboardList,
  Save
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../../services/api"

import {
  taskPriorities,
  getDateInput
} from "../../utils/taskutils"

function TaskForm({
  employees,
  selectedTask,
  onClose,
  onSuccess,
  darkMode
}) {
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    title: selectedTask?.title || "",

    description: selectedTask?.description || "",

    assignedTo: selectedTask?.assignedTo?._id || "",

    priority: selectedTask?.priority || "Medium",

    startDate: selectedTask
      ? getDateInput(selectedTask.startDate)
      : getDateInput(new Date()),

    dueDate: selectedTask
      ? getDateInput(selectedTask.dueDate)
      : ""
  })

  const inputStyle = `w-full px-4 py-3 rounded-xl border
    outline-none focus:ring-2 focus:ring-blue-500
    ${
      darkMode
        ? "bg-slate-800 border-slate-600 text-white"
        : "bg-white border-slate-200 text-slate-800"
    }`

  function handleChange(e) {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (loading) return

    if (!form.title.trim()) {
      return toast.error("Enter task title")
    }

    if (!form.assignedTo) {
      return toast.error("Select an employee")
    }

    if (form.dueDate < form.startDate) {
      return toast.error("Invalid due date")
    }

    try {
      setLoading(true)

      let response

      if (selectedTask) {
        response = await api.put(
          `/tasks/${selectedTask._id}`,
          form
        )
      } else {
        response = await api.post("/tasks", form)
      }

      toast.success(response.data.message)

      onSuccess()
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to save task"
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[80] bg-black/50
    backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Task form"
        className={`w-full max-w-2xl rounded-3xl shadow-2xl
        max-h-[92vh] overflow-y-auto
        ${
          darkMode
            ? "bg-[#152238] text-white"
            : "bg-white text-slate-800"
        }`}
      >
        <div className="bg-gradient-to-r from-[#002B5B]
        to-blue-600 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ClipboardList size={28} />

            <div>
              <h2 className="text-xl font-bold">
                {selectedTask ? "Edit Task" : "Create New Task"}
              </h2>

              <p className="text-sm text-blue-200">
                VividNex Workspace
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
            className="bg-white/15 p-2 rounded-xl"
          >
            <X size={22} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-5"
        >
          <div>
            <label className="block text-sm font-semibold mb-2">
              Task Title *
            </label>

            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Enter task title"
              maxLength={150}
              required
              className={inputStyle}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">
              Description
            </label>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the task..."
              rows={4}
              maxLength={5000}
              className={inputStyle}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">
              Assign Employee *
            </label>

            <select
              name="assignedTo"
              value={form.assignedTo}
              onChange={handleChange}
              required
              className={inputStyle}
            >
              <option value="">Select employee</option>

              {employees.map((employee) => (
                <option
                  key={employee._id}
                  value={employee._id}
                >
                  {employee.employeeId} - {employee.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2">
              Priority
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {taskPriorities.map((priority) => (
                <button
                  type="button"
                  key={priority}
                  onClick={() =>
                    setForm({
                      ...form,
                      priority
                    })
                  }
                  className={`rounded-xl py-3 text-sm font-medium border
                  ${
                    form.priority === priority
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "border-slate-300"
                  }`}
                >
                  {priority}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold mb-2">
                Start Date *
              </label>

              <input
                type="date"
                name="startDate"
                value={form.startDate}
                onChange={handleChange}
                required
                className={inputStyle}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Due Date *
              </label>

              <input
                type="date"
                name="dueDate"
                min={form.startDate}
                value={form.dueDate}
                onChange={handleChange}
                required
                className={inputStyle}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-5 py-3 border border-slate-300 rounded-xl"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2
              bg-blue-600 hover:bg-blue-700 text-white
              rounded-xl px-5 py-3 font-semibold disabled:opacity-50"
            >
              <Save size={18} />

              {loading
                ? "Saving..."
                : selectedTask
                  ? "Update Task"
                  : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default TaskForm