import { useDraggable } from "@dnd-kit/core"

import {
  CalendarDays,
  MessageSquare,
  GripVertical,
  Flag,
  ArrowUpRight
} from "lucide-react"

import { motion } from "framer-motion"

import {
  priorityColors,
  statusColors,
  getInitials,
  getDeadline
} from "../../utils/taskutils"

function TaskCard({
  task,
  darkMode,
  onOpen,
  disabled = false,
  overlay = false
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    isDragging
  } = useDraggable({
    id: overlay ? `preview-${task._id}` : task._id,
    data: { task },
    disabled: disabled || overlay
  })

  const employee = task.assignedTo

  const overdue =
    task.status !== "Completed" &&
    new Date(task.dueDate) < new Date()

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl border p-4 shadow-sm
      transition-shadow hover:shadow-lg
      ${
        darkMode
          ? "bg-[#1C2D46] border-slate-700 text-white"
          : "bg-white border-slate-100 text-slate-800"
      }
      ${isDragging ? "opacity-30" : ""}
      ${overlay ? "rotate-2 shadow-2xl" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`flex items-center gap-1
          px-2.5 py-1 text-[11px] font-semibold
          rounded-lg ${priorityColors[task.priority]}`}
        >
          <Flag size={12} />
          {task.priority}
        </span>

        <div className="flex items-center gap-2">
          {!overlay && (
            <button
              {...listeners}
              {...attributes}
              aria-label={`Drag ${task.title}`}
              disabled={disabled}
              className="cursor-grab active:cursor-grabbing
              touch-none text-slate-400 hover:text-blue-500"
            >
              <GripVertical size={19} />
            </button>
          )}

          <button
            onClick={() => onOpen(task)}
            aria-label="View task"
            className="text-slate-400 hover:text-blue-500"
          >
            <ArrowUpRight size={18} />
          </button>
        </div>
      </div>

      <button
        onClick={() => onOpen(task)}
        className="w-full text-left mt-4"
      >
        <p className="text-[10px] tracking-wider opacity-50">
          {task.taskId}
        </p>

        <h3 className="font-semibold text-[15px] leading-6 mt-1 break-words">
          {task.title}
        </h3>

        <p className="text-xs opacity-60 mt-2
        leading-5 line-clamp-2 break-words">
          {task.description || "No description added"}
        </p>
      </button>

      <div className="mt-5">
        <div className="flex justify-between mb-2 text-xs">
          <span className="opacity-60">Progress</span>

          <span className="font-semibold">
            {task.progress}%
          </span>
        </div>

        <div
          className={`h-1.5 rounded-full overflow-hidden
          ${darkMode ? "bg-slate-700" : "bg-slate-100"}`}
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${task.progress}%` }}
            transition={{ duration: 0.5 }}
            className="h-full rounded-full"
            style={{
              backgroundColor: statusColors[task.status]
            }}
          />
        </div>
      </div>

      <div
        className={`flex justify-between items-center
        gap-2 mt-5 text-xs
        ${overdue ? "text-red-500" : "opacity-70"}`}
      >
        <span className="flex items-center gap-1.5">
          <CalendarDays size={14} />

          {getDeadline(task)}
        </span>

        <span className="flex items-center gap-1">
          <MessageSquare size={14} />

          {task.commentCount || 0}
        </span>
      </div>

      <div
        className={`mt-4 pt-4 border-t flex items-center gap-2
        ${darkMode ? "border-slate-700" : "border-slate-100"}`}
      >
        {employee?.profilePhoto ? (
          <img
            src={employee.profilePhoto}
            alt={employee.name}
            className="w-8 h-8 rounded-full object-cover"
          />
        ) : (
          <div className="w-8 h-8 shrink-0 rounded-full
          bg-gradient-to-br from-blue-500 to-violet-600
          text-white text-xs font-bold flex items-center justify-center">
            {getInitials(employee?.name)}
          </div>
        )}

        <div className="min-w-0">
          <p className="text-xs font-semibold truncate">
            {employee?.name || "Unavailable"}
          </p>

          <p className="text-[11px] opacity-50 truncate">
            {employee?.designation || task.department}
          </p>
        </div>
      </div>
    </div>
  )
}

export default TaskCard