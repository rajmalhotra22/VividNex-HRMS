import { Eye } from "lucide-react"

import {
  priorityColors,
  taskStatuses,
  formatTaskDate
} from "../../utils/taskutils"

function TaskList({
  tasks,
  darkMode,
  onOpen,
  onStatusChange,
  disabled
}) {
  return (
    <div
      className={`rounded-3xl border shadow-sm overflow-hidden
      ${
        darkMode
          ? "bg-[#152238] text-white border-slate-700"
          : "bg-white text-slate-800 border-slate-100"
      }`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm whitespace-nowrap">
          <thead
            className={darkMode ? "bg-slate-800" : "bg-slate-50"}
          >
            <tr>
              {[
                "Task",
                "Assigned To",
                "Priority",
                "Status",
                "Progress",
                "Due Date",
                "Action"
              ].map((heading) => (
                <th
                  key={heading}
                  className="px-5 py-4 text-left font-semibold"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {tasks.map((task) => (
              <tr
                key={task._id}
                className={`border-t ${
                  darkMode
                    ? "border-slate-700 hover:bg-slate-800"
                    : "border-slate-100 hover:bg-blue-50"
                }`}
              >
                <td className="px-5 py-4">
                  <p className="font-semibold max-w-56 truncate">
                    {task.title}
                  </p>

                  <p className="text-xs opacity-50">
                    {task.taskId}
                  </p>
                </td>

                <td className="px-5 py-4">
                  {task.assignedTo?.name || "-"}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`px-3 py-1 rounded-full
                    text-xs font-semibold
                    ${priorityColors[task.priority]}`}
                  >
                    {task.priority}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <select
                    value={task.status}
                    disabled={disabled}
                    onChange={(e) =>
                      onStatusChange(task, e.target.value)
                    }
                    className={`px-3 py-2 rounded-lg border
                    ${
                      darkMode
                        ? "bg-slate-800 border-slate-600"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    {taskStatuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </td>

                <td className="px-5 py-4">
                  <div className="w-28">
                    <p className="text-xs mb-1">
                      {task.progress}%
                    </p>

                    <div className="bg-slate-200 rounded-full h-1.5">
                      <div
                        className="bg-blue-500 rounded-full h-full"
                        style={{ width: `${task.progress}%` }}
                      />
                    </div>
                  </div>
                </td>

                <td
                  className={`px-5 py-4 ${
                    task.isOverdue ? "text-red-500" : ""
                  }`}
                >
                  {formatTaskDate(task.dueDate)}
                </td>

                <td className="px-5 py-4">
                  <button
                    onClick={() => onOpen(task)}
                    aria-label="View task"
                    className="bg-blue-100 text-blue-600 p-2 rounded-xl"
                  >
                    <Eye size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!tasks.length && (
          <p className="text-center py-16 opacity-60">
            No tasks found
          </p>
        )}
      </div>
    </div>
  )
}

export default TaskList