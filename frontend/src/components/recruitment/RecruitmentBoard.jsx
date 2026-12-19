import { useState } from "react"
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  rectIntersection
} from "@dnd-kit/core"
import { CSS } from "@dnd-kit/utilities"
import { Inbox } from "lucide-react"

import { candidateStages, formatCandidateName, formatIndiaDate, statusClass } from "../../utils/recruitmentUtils"

function CandidateCard({ application, onOpen, overlay = false }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: application._id,
    data: { application }
  })
  const candidate = application.candidate || {}
  const skills = candidate.skills || []
  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging && !overlay ? 0.4 : 1
  }

  return (
    <article
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(application._id)}
      className="cursor-grab rounded-2xl border border-slate-200 bg-white p-4 shadow-sm active:cursor-grabbing"
    >
      <div className="flex items-start gap-3">
        {candidate.photo ? (
          <img src={candidate.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
            {formatCandidateName(candidate.name)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-sm font-bold text-slate-800">{candidate.name}</h4>
          <p className="truncate text-xs text-slate-500">{application.job?.title}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>{candidate.experience || 0} yrs</span>
        <span>·</span>
        <span>{formatIndiaDate(application.applicationDate)}</span>
      </div>
      {application.nextInterview && (
        <p className="mt-2 text-xs text-violet-700">
          Interview: {formatIndiaDate(application.nextInterview)}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-1">
        {skills.slice(0, 3).map((skill) => (
          <span key={skill} className="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-600">
            {skill}
          </span>
        ))}
        {skills.length > 3 && (
          <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-500">
            +{skills.length - 3}
          </span>
        )}
      </div>
      <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusClass(application.status)}`}>
        {application.status}
      </span>
    </article>
  )
}

function CandidateColumn({ status, applications, onOpen }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  return (
    <section
      ref={setNodeRef}
      className={`min-h-[400px] rounded-2xl border-2 p-3 transition-colors ${
        isOver ? "border-blue-400 bg-blue-50" : "border-transparent bg-slate-100/80"
      }`}
    >
      <header className="mb-3 flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-sm">
        <h3 className="text-xs font-bold text-slate-700">{status}</h3>
        <span className="rounded-full bg-blue-100 px-2 py-1 text-[10px] font-bold text-blue-700">{applications.length}</span>
      </header>
      <div className="space-y-3">
        {applications.map((application) => (
          <CandidateCard key={application._id} application={application} onOpen={onOpen} />
        ))}
      </div>
      {!applications.length && (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-400">
          <Inbox size={22} className="mx-auto mb-2" />
          Drop candidates here
        </div>
      )}
    </section>
  )
}

export default function RecruitmentBoard({ applications, onOpen, onStatusChange, disabled }) {
  const [active, setActive] = useState(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  )

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={rectIntersection}
      onDragStart={({ active: drag }) => setActive(drag.data.current?.application || null)}
      onDragCancel={() => setActive(null)}
      onDragEnd={({ active: drag, over }) => {
        setActive(null)
        if (!over || disabled) return
        const application = drag.data.current?.application
        if (application && application.status !== over.id) onStatusChange(application, over.id)
      }}
    >
      <div className="overflow-x-auto pb-3">
        <div className="grid min-w-[1450px] grid-cols-8 gap-3">
          {candidateStages.map((status) => (
            <CandidateColumn
              key={status}
              status={status}
              applications={applications.filter((application) => application.status === status)}
              onOpen={onOpen}
            />
          ))}
        </div>
      </div>
      <DragOverlay>
        {active && <CandidateCard application={active} onOpen={onOpen} overlay />}
      </DragOverlay>
    </DndContext>
  )
}
