import {
  useState,
  useEffect,
  useMemo
} from "react"

import {
  Plus,
  Search,
  LayoutGrid,
  List,
  RefreshCw,
  ClipboardList,
  Target,
  SlidersHorizontal,
  X
} from "lucide-react"

import { motion } from "framer-motion"

import toast from "react-hot-toast"

import api from "../services/api"

import TaskStats from "../components/tasks/TaskStats"
import TaskBoard from "../components/tasks/TaskBoard"
import TaskList from "../components/tasks/TaskList"
import TaskForm from "../components/tasks/TaskForm"
import TaskDetails from "../components/tasks/TaskDetails"

import {
  taskStatuses,
  taskPriorities
} from "../utils/taskutils"

function Tasks({ user, darkMode }) {
  const [tasks, setTasks] = useState([])

  const [stats, setStats] = useState(null)

  const [employees, setEmployees] = useState([])

  const [loading, setLoading] = useState(true)

  const [updating, setUpdating] = useState(false)

  const [error, setError] = useState("")

  const [refresh, setRefresh] = useState(0)

  const [search, setSearch] = useState("")

  const [priority, setPriority] = useState("All")

  const [status, setStatus] = useState("All")

  const [assignedEmployee, setAssignedEmployee] =
    useState("All")

  const [overdueOnly, setOverdueOnly] = useState(false)

  const [view, setView] = useState(
    () => localStorage.getItem("vividnex-task-view") || "board"
  )

  const [showForm, setShowForm] = useState(false)

  const [selectedTask, setSelectedTask] = useState(null)

  const [detailsId, setDetailsId] = useState(null)

  const canCreate = [
    "Admin",
    "HR",
    "Manager"
  ].includes(user?.role)

  useEffect(() => {
    localStorage.setItem(
      "vividnex-task-view",
      view
    )
  }, [view])

  useEffect(() => {
    let active = true

    async function loadTasks() {
      try {
        setError("")
        setLoading(true)

        const requests = [
          api.get("/tasks"),
          api.get("/tasks/stats")
        ]

        if (canCreate) {
          requests.push(api.get("/tasks/employees"))
        }

        const results = await Promise.all(requests)

        if (!active) return

        setTasks(results[0].data.tasks || [])

        setStats(results[1].data)

        if (canCreate) {
          setEmployees(results[2].data.employees || [])
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            "Unable to load tasks"
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadTasks()

    return () => {
      active = false
    }
  }, [refresh, canCreate])

  function refreshTasks() {
    setRefresh((previous) => previous + 1)
  }

  function openCreateForm() {
    setSelectedTask(null)
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setSelectedTask(null)
  }

  function openTask(task) {
    setDetailsId(task._id)
  }

  function editTask(task) {
    setDetailsId(null)
    setSelectedTask(task)
    setShowForm(true)
  }

  function taskSaved() {
    closeForm()
    refreshTasks()
  }

  function resetFilters() {
    setSearch("")
    setPriority("All")
    setStatus("All")
    setAssignedEmployee("All")
    setOverdueOnly(false)
  }

  async function updateStatus(task, newStatus) {
    if (updating || task.status === newStatus) return

    const oldTasks = tasks

    try {
      setUpdating(true)

      const progressMap = {
        "To Do": 0,
        "In Progress": 25,
        "In Review": 90,
        "Completed": 100
      }

      setTasks((previous) =>
        previous.map((item) =>
          item._id === task._id
            ? {
                ...item,
                status: newStatus,
                progress: progressMap[newStatus]
              }
            : item
        )
      )

      await api.patch(`/tasks/${task._id}/status`, {
        status: newStatus
      })

      toast.success(`Task moved to ${newStatus}`)

      refreshTasks()
    } catch (err) {
      setTasks(oldTasks)

      toast.error(
        err.response?.data?.message ||
        "Unable to update task"
      )
    } finally {
      setUpdating(false)
    }
  }

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const text = `
        ${task.title}
        ${task.taskId}
        ${task.description}
        ${task.assignedTo?.name || ""}
        ${task.assignedTo?.employeeId || ""}
        ${task.department}
      `.toLowerCase()

      const searchMatch = text.includes(
        search.trim().toLowerCase()
      )

      const priorityMatch =
        priority === "All" ||
        task.priority === priority

      const statusMatch =
        status === "All" ||
        task.status === status

      const employeeMatch =
        assignedEmployee === "All" ||
        task.assignedTo?._id === assignedEmployee

      const overdueMatch =
        !overdueOnly || task.isOverdue

      return (
        searchMatch &&
        priorityMatch &&
        statusMatch &&
        employeeMatch &&
        overdueMatch
      )
    })
  }, [
    tasks,
    search,
    priority,
    status,
    assignedEmployee,
    overdueOnly
  ])

  const inputStyle = `px-4 py-3 text-sm rounded-xl
    border outline-none focus:ring-2 focus:ring-blue-500
    ${
      darkMode
        ? "bg-slate-800 border-slate-600 text-white"
        : "bg-white border-slate-200 text-slate-700"
    }`

  const activeFilters =
    search ||
    priority !== "All" ||
    status !== "All" ||
    assignedEmployee !== "All" ||
    overdueOnly

  return (
    <div
      className={`space-y-6 min-w-0
      ${darkMode ? "text-white" : "text-slate-800"}`}
    >
      <div className="relative overflow-hidden rounded-3xl
      bg-gradient-to-r from-[#082654] via-[#164ABA]
      to-indigo-600 text-white p-6 md:p-8">

        <div className="absolute -right-24 -top-28
        w-96 h-96 rounded-full border-[55px]
        border-white/10 pointer-events-none" />

        <div className="absolute right-48 -bottom-28
        w-64 h-64 rounded-full bg-white/5 pointer-events-none" />

        <div className="relative flex flex-wrap justify-between items-center gap-6">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="flex items-center gap-2
              bg-white/15 text-xs font-semibold
              px-3 py-1.5 rounded-full">
                <ClipboardList size={15} />

                VIVIDNEX WORKSPACE
              </span>
            </div>

            <h1 className="text-3xl font-bold">
              Task Management
            </h1>

            <p className="text-blue-100 text-sm mt-2">
              Organize your work, track progress and meet deadlines.
            </p>

            {canCreate && (
              <button
                onClick={openCreateForm}
                disabled={loading || !!error}
                className="mt-6 flex items-center gap-2
                bg-white text-blue-700 hover:bg-blue-50
                font-semibold rounded-xl px-5 py-3
                shadow-md disabled:opacity-50"
              >
                <Plus size={20} />

                Create Task
              </button>
            )}
          </div>

          <div className="bg-white/10 border border-white/20
          backdrop-blur-md rounded-3xl p-5 min-w-48">
            <div className="flex items-center gap-2">
              <Target size={20} />

              <p className="text-sm">
                Completion Rate
              </p>
            </div>

            <h2 className="text-4xl font-bold mt-3">
              {stats?.completionRate ?? 0}%
            </h2>

            <div className="h-2 bg-white/20 rounded-full mt-4 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${stats?.completionRate ?? 0}%`
                }}
                transition={{ duration: 0.8 }}
                className="h-full bg-emerald-300 rounded-full"
              />
            </div>

            <p className="text-xs text-blue-100 mt-3">
              {stats?.completed ?? 0} of {stats?.totalTasks ?? 0} tasks completed
            </p>
          </div>
        </div>
      </div>

      {loading && !stats ? (
        <div className="flex justify-center py-24">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="text-center py-20">
          <p className="text-red-500 font-semibold">
            {error}
          </p>

          <button
            onClick={refreshTasks}
            className="mt-4 bg-blue-600 text-white
            px-5 py-3 rounded-xl"
          >
            Try Again
          </button>
        </div>
      ) : (
        <>
          <TaskStats
            stats={stats}
            darkMode={darkMode}
          />

          <div
            className={`rounded-3xl p-5 border shadow-sm
            ${
              darkMode
                ? "bg-[#152238] border-slate-700"
                : "bg-white border-slate-100"
            }`}
          >
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div className="flex items-center gap-3">
                <SlidersHorizontal
                  size={20}
                  className="text-blue-500"
                />

                <h3 className="font-semibold">
                  Task Workspace
                </h3>

                <span className="bg-blue-100 text-blue-700
                px-3 py-1 rounded-full text-xs font-bold">
                  {filteredTasks.length}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`flex gap-1 rounded-xl p-1
                  ${darkMode ? "bg-slate-800" : "bg-slate-100"}`}
                >
                  <button
                    onClick={() => setView("board")}
                    className={`flex items-center gap-2 rounded-lg
                    px-4 py-2 text-sm font-medium
                    ${
                      view === "board"
                        ? "bg-blue-600 text-white shadow-sm"
                        : ""
                    }`}
                  >
                    <LayoutGrid size={17} />

                    Board
                  </button>

                  <button
                    onClick={() => setView("list")}
                    className={`flex items-center gap-2 rounded-lg
                    px-4 py-2 text-sm font-medium
                    ${
                      view === "list"
                        ? "bg-blue-600 text-white shadow-sm"
                        : ""
                    }`}
                  >
                    <List size={17} />

                    List
                  </button>
                </div>

                <button
                  onClick={refreshTasks}
                  disabled={loading || updating}
                  aria-label="Refresh tasks"
                  className="p-3 rounded-xl bg-blue-100 text-blue-600"
                >
                  <RefreshCw
                    size={18}
                    className={loading ? "animate-spin" : ""}
                  />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 mt-5">
              <div className="relative flex-1 min-w-48">
                <Search
                  size={18}
                  className="absolute left-3 top-3.5 text-slate-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tasks or employees..."
                  className={`${inputStyle} w-full pl-10`}
                />
              </div>

              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className={inputStyle}
              >
                <option value="All">
                  All Priorities
                </option>

                {taskPriorities.map((item) => (
                  <option key={item}>
                    {item}
                  </option>
                ))}
              </select>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={inputStyle}
              >
                <option value="All">
                  All Status
                </option>

                {taskStatuses.map((item) => (
                  <option key={item}>
                    {item}
                  </option>
                ))}
              </select>

              {canCreate && (
                <select
                  value={assignedEmployee}
                  onChange={(e) =>
                    setAssignedEmployee(e.target.value)
                  }
                  className={`${inputStyle} max-w-full`}
                >
                  <option value="All">
                    All Employees
                  </option>

                  {employees.map((employee) => (
                    <option
                      key={employee._id}
                      value={employee._id}
                    >
                      {employee.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                onClick={() => setOverdueOnly(!overdueOnly)}
                className={`px-4 py-3 rounded-xl text-sm font-semibold
                ${
                  overdueOnly
                    ? "bg-red-600 text-white"
                    : "bg-red-100 text-red-600"
                }`}
              >
                Overdue
              </button>

              {activeFilters && (
                <button
                  onClick={resetFilters}
                  className="flex items-center gap-1
                  text-sm text-blue-500"
                >
                  <X size={16} />

                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {view === "board" ? (
            <TaskBoard
              tasks={filteredTasks}
              darkMode={darkMode}
              onOpen={openTask}
              onStatusChange={updateStatus}
              disabled={loading || updating}
            />
          ) : (
            <TaskList
              tasks={filteredTasks}
              darkMode={darkMode}
              onOpen={openTask}
              onStatusChange={updateStatus}
              disabled={loading || updating}
            />
          )}
        </>
      )}

      {showForm && canCreate && (
        <TaskForm
          employees={employees}
          selectedTask={selectedTask}
          darkMode={darkMode}
          onClose={closeForm}
          onSuccess={taskSaved}
        />
      )}

      {detailsId && (
        <TaskDetails
          key={detailsId}
          taskId={detailsId}
          user={user}
          darkMode={darkMode}
          onClose={() => setDetailsId(null)}
          onEdit={editTask}
          onRefresh={refreshTasks}
        />
      )}
    </div>
  )
}

export default Tasks