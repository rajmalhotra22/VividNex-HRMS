import { useState } from "react"

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  rectIntersection
} from "@dnd-kit/core"

import {
  CircleDashed,
  Clock3,
  Eye,
  CircleCheck,
  Inbox
} from "lucide-react"

import TaskCard from "./TaskCard"

import {
  taskStatuses,
  statusColors
} from "../../utils/taskutils"

const icons = {
  "To Do": CircleDashed,
  "In Progress": Clock3,
  "In Review": Eye,
  "Completed": CircleCheck
}

function TaskColumn({
  status,
  tasks,
  darkMode,
  onOpen,
  disabled
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: status
  })

  const Icon = icons[status]

  const color = statusColors[status]

  return (
    <div
      ref={setNodeRef}
      className={`rounded-3xl p-3 min-h-[420px]
      border-2 transition-colors
      ${
        darkMode
          ? "bg-[#101D31]"
          : "bg-slate-100/80"
      }`}
      style={{
        borderColor: isOver ? color : "transparent",
        backgroundColor: isOver
          ? `${color}15`
          : undefined
      }}
    >
      <div
        className="flex justify-between items-center
        rounded-2xl p-3 mb-4"
        style={{
          backgroundColor: `${color}15`
        }}
      >
        <div
          className="flex items-center gap-2"
          style={{ color }}
        >
          <Icon size={19} />

          <h3 className="font-bold text-sm">
            {status}
          </h3>
        </div>

        <span
          className="w-7 h-7 rounded-lg flex
          justify-center items-center text-xs font-bold text-white"
          style={{ backgroundColor: color }}
        >
          {tasks.length}
        </span>
      </div>

      <div className="space-y-4">
        {tasks.map((task) => (
          <TaskCard
            key={task._id}
            task={task}
            darkMode={darkMode}
            onOpen={onOpen}
            disabled={disabled}
          />
        ))}
      </div>

      {tasks.length === 0 && (
        <div
          className={`mt-3 border-2 border-dashed
          rounded-2xl py-12 text-center
          ${
            darkMode
              ? "border-slate-700 text-slate-400"
              : "border-slate-300 text-slate-400"
          }`}
        >
          <Inbox size={32} className="mx-auto mb-3" />

          <p className="text-sm">
            Drop a task here
          </p>
        </div>
      )}
    </div>
  )
}

function TaskBoard({
  tasks,
  darkMode,
  onOpen,
  onStatusChange,
  disabled
}) {
  const [activeTask, setActiveTask] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6
      }
    }),

    useSensor(KeyboardSensor)
  )

  function handleDragStart(event) {
    setActiveTask(event.active.data.current?.task)
  }

  function handleDragEnd(event) {
    const { active, over } = event

    setActiveTask(null)

    if (!over || disabled) return

    const task = active.data.current?.task

    const newStatus = over.id

    if (
      !task ||
      !taskStatuses.includes(newStatus) ||
      task.status === newStatus
    ) {
      return
    }

    onStatusChange(task, newStatus)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={rectIntersection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTask(null)}
    >
      <div className="overflow-x-auto pb-5">
        <div className="grid grid-cols-4 gap-4 min-w-[1050px]">
          {taskStatuses.map((status) => (
            <TaskColumn
              key={status}
              status={status}
              tasks={tasks.filter(
                (task) => task.status === status
              )}
              darkMode={darkMode}
              onOpen={onOpen}
              disabled={disabled}
            />
          ))}
        </div>
      </div>

      <DragOverlay>
        {activeTask && (
          <TaskCard
            task={activeTask}
            darkMode={darkMode}
            onOpen={onOpen}
            overlay
          />
        )}
      </DragOverlay>
    </DndContext>
  )
}

export default TaskBoard