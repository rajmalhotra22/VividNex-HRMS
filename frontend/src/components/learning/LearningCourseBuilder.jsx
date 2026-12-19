import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, Plus, Trash2 } from "lucide-react"
import { useState } from "react"

const fieldClass = "w-full rounded-xl border px-3 py-2 text-sm outline-none focus:border-blue-500"

function createLesson(position = 0) {
  return {
    _localId: crypto.randomUUID(),
    title: "",
    type: "Text Article",
    description: "",
    content: "",
    videoUrl: "",
    externalUrl: "",
    durationMinutes: 0,
    mandatory: true,
    position,
    resources: [],
    quiz: {
      title: "",
      instructions: "",
      passingPercentage: 70,
      timeLimitMinutes: 0,
      maximumAttempts: 3,
      randomizeQuestions: false,
      randomizeAnswers: false,
      resultVisibility: "Immediately",
      allowRetake: true,
      negativeMarking: false,
      questions: []
    },
    assignment: {
      title: "",
      instructions: "",
      maximumMarks: 100,
      allowedTypes: ["Text", "File"],
      allowedExtensions: [".pdf", ".doc", ".docx", ".txt"],
      allowLateSubmission: false,
      allowResubmission: true,
      required: true
    }
  }
}

function createModule(position = 0) {
  return {
    _localId: crypto.randomUUID(),
    title: "",
    description: "",
    position,
    chapters: [{
      _localId: crypto.randomUUID(),
      title: "Chapter 1",
      position: 0,
      lessons: [createLesson()]
    }]
  }
}

function createCourseState(course) {
  if (!course) return {
    title: "",
    description: "",
    category: "",
    instructorName: "",
    instructorProfile: "",
    difficulty: "Beginner",
    durationMinutes: 30,
    objectives: [],
    prerequisites: [],
    skillsCovered: [],
    assignedDepartments: [],
    assignedEmployees: [],
    enrollmentDeadline: "",
    completionDeadline: "",
    passingPercentage: 70,
    mandatory: false,
    certificateAvailable: true,
    certificateValidityDays: 0,
    language: "English",
    allowSelfEnrollment: true,
    enrollmentApprovalRequired: false,
    sequentialLearning: true,
    thumbnailUrl: "",
    modules: [createModule()]
  }
  const result = { ...course }
  result.enrollmentDeadline = course.enrollmentDeadline?.slice(0, 10) || ""
  result.completionDeadline = course.completionDeadline?.slice(0, 10) || ""
  result.modules = course.modules?.length
    ? course.modules.map((module) => ({
      ...module,
      _localId: crypto.randomUUID(),
      chapters: (module.chapters || []).map((chapter) => ({
        ...chapter,
        _localId: crypto.randomUUID(),
        lessons: (chapter.lessons || []).map((lesson) => ({
          ...lesson,
          _localId: crypto.randomUUID()
        }))
      }))
    }))
    : [createModule()]
  return result
}

function SortableItem({ id, children, darkMode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-xl border p-3 ${isDragging ? "z-10 opacity-60" : ""} ${darkMode ? "border-slate-700 bg-slate-800" : "border-slate-200 bg-white"}`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <button type="button" className="cursor-grab text-slate-400" aria-label="Drag to reorder" {...attributes} {...listeners}>
          <GripVertical size={17} />
        </button>
        {children}
      </div>
    </div>
  )
}

function LearningCourseBuilder({ course, departments, employees, courses, darkMode, saving, onSave, onCancel }) {
  const [values, setValues] = useState(() => createCourseState(course))
  const [thumbnail, setThumbnail] = useState(null)
  const [lessonFiles, setLessonFiles] = useState({})
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )
  const input = `${fieldClass} ${darkMode ? "border-slate-600 bg-slate-900 text-slate-100" : "border-slate-200 bg-white text-slate-800"}`
  const text = darkMode ? "text-slate-200" : "text-slate-700"

  function setField(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
  }

  function updateModule(index, change) {
    setValues((current) => ({
      ...current,
      modules: current.modules.map((module, itemIndex) =>
        itemIndex === index ? { ...module, ...change } : module
      )
    }))
  }

  function updateChapter(moduleIndex, chapterIndex, change) {
    const modules = [...values.modules]
    const module = { ...modules[moduleIndex], chapters: [...modules[moduleIndex].chapters] }
    module.chapters[chapterIndex] = { ...module.chapters[chapterIndex], ...change }
    modules[moduleIndex] = module
    setField("modules", modules)
  }

  function updateLesson(moduleIndex, chapterIndex, lessonIndex, change) {
    const modules = [...values.modules]
    const module = { ...modules[moduleIndex], chapters: [...modules[moduleIndex].chapters] }
    const chapter = { ...module.chapters[chapterIndex], lessons: [...module.chapters[chapterIndex].lessons] }
    chapter.lessons[lessonIndex] = { ...chapter.lessons[lessonIndex], ...change }
    module.chapters[chapterIndex] = chapter
    modules[moduleIndex] = module
    setField("modules", modules)
  }

  function moveItem(items, activeId, overId, prefix) {
    if (!overId || activeId === overId) return items
    const from = items.findIndex((item, index) => `${prefix}-${item._id || item._localId || index}` === activeId)
    const to = items.findIndex((item, index) => `${prefix}-${item._id || item._localId || index}` === overId)
    return from < 0 || to < 0 ? items : arrayMove(items, from, to)
  }

  function addQuestion(moduleIndex, chapterIndex, lessonIndex) {
    const lesson = values.modules[moduleIndex].chapters[chapterIndex].lessons[lessonIndex]
    const questions = [...(lesson.quiz?.questions || []), {
      prompt: "",
      type: "Single Choice",
      options: ["", ""],
      correctOptions: [0],
      marks: 1
    }]
    updateLesson(moduleIndex, chapterIndex, lessonIndex, {
      quiz: { ...lesson.quiz, questions }
    })
  }

  function updateQuestion(moduleIndex, chapterIndex, lessonIndex, questionIndex, change) {
    const lesson = values.modules[moduleIndex].chapters[chapterIndex].lessons[lessonIndex]
    const questions = [...(lesson.quiz?.questions || [])]
    questions[questionIndex] = { ...questions[questionIndex], ...change }
    updateLesson(moduleIndex, chapterIndex, lessonIndex, {
      quiz: { ...lesson.quiz, questions }
    })
  }

  function removeLesson(moduleIndex, chapterIndex, lessonIndex) {
    if (!window.confirm("Remove this lesson from the draft curriculum?")) return
    const chapter = values.modules[moduleIndex].chapters[chapterIndex]
    updateChapter(moduleIndex, chapterIndex, {
      lessons: chapter.lessons.filter((_, index) => index !== lessonIndex)
    })
  }

  function handleSubmit(event) {
    event.preventDefault()
    const uploads = []
    const modules = values.modules.map((module, moduleIndex) => {
      const savedModule = { ...module }
      delete savedModule._localId
      return {
        ...savedModule,
        chapters: module.chapters.map((chapter, chapterIndex) => {
          const savedChapter = { ...chapter }
          delete savedChapter._localId
          return {
            ...savedChapter,
            lessons: chapter.lessons.map((lesson, lessonIndex) => {
          const file = lessonFiles[lesson._localId]
          if (file) uploads.push({ moduleIndex, chapterIndex, lessonIndex, file })
          const { _localId, ...savedLesson } = lesson
          return savedLesson
            })
          }
        })
      }
    })
    const editableValues = Object.fromEntries(
      Object.entries(values).filter(([key]) => key !== "status")
    )
    const payload = {
      ...editableValues,
      durationMinutes: Number(values.durationMinutes),
      passingPercentage: Number(values.passingPercentage),
      certificateValidityDays: Number(values.certificateValidityDays || 0),
      objectives: Array.isArray(values.objectives)
        ? values.objectives
        : String(values.objectives || "").split("\n").map((item) => item.trim()).filter(Boolean),
      skillsCovered: Array.isArray(values.skillsCovered)
        ? values.skillsCovered
        : String(values.skillsCovered || "").split(",").map((item) => item.trim()).filter(Boolean),
      modules: modules.map((module) => ({
        ...module,
        chapters: module.chapters.map((chapter) => ({
          ...chapter,
          lessons: chapter.lessons.map((lesson) => ({
            ...lesson,
            quiz: {
              ...lesson.quiz,
              deadline: lesson.quiz?.deadline
                ? new Date(lesson.quiz.deadline).toISOString()
                : null
            },
            assignment: {
              ...lesson.assignment,
              dueDate: lesson.assignment?.dueDate
                ? new Date(lesson.assignment.dueDate).toISOString()
                : null
            }
          }))
        }))
      }))
    }
    onSave(payload, thumbnail, uploads)
  }

  return (
    <form onSubmit={handleSubmit} className={`max-h-[85vh] space-y-5 overflow-y-auto rounded-2xl border p-5 shadow-2xl ${darkMode ? "border-slate-700 bg-[#152238] text-slate-100" : "border-slate-200 bg-white text-slate-800"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-500">{course ? "Edit course draft" : "New course"}</p>
          <h2 className="mt-1 text-xl font-bold">{course?.courseId || "Course setup"}</h2>
        </div>
        <button type="button" onClick={onCancel} className="rounded-lg px-3 py-1 text-sm text-slate-500 hover:bg-slate-100">Close</button>
      </div>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <label className={`text-xs font-semibold ${text}`}>Course title<input required maxLength={180} className={`${input} mt-1`} value={values.title} onChange={(event) => setField("title", event.target.value)} /></label>
        <label className={`text-xs font-semibold ${text}`}>Category<input required maxLength={100} className={`${input} mt-1`} value={values.category} onChange={(event) => setField("category", event.target.value)} placeholder="Engineering, Compliance..." /></label>
        <label className={`text-xs font-semibold ${text}`}>Difficulty<select className={`${input} mt-1`} value={values.difficulty} onChange={(event) => setField("difficulty", event.target.value)}>{["Beginner", "Intermediate", "Advanced"].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className={`text-xs font-semibold ${text}`}>Duration (minutes)<input required type="number" min="1" max="100000" className={`${input} mt-1`} value={values.durationMinutes} onChange={(event) => setField("durationMinutes", event.target.value)} /></label>
        <label className={`text-xs font-semibold ${text}`}>Instructor<input maxLength={120} className={`${input} mt-1`} value={values.instructorName} onChange={(event) => setField("instructorName", event.target.value)} /></label>
        <label className={`text-xs font-semibold ${text}`}>Language<input maxLength={40} className={`${input} mt-1`} value={values.language} onChange={(event) => setField("language", event.target.value)} /></label>
        <label className={`text-xs font-semibold ${text}`}>Passing percentage<input type="number" min="0" max="100" className={`${input} mt-1`} value={values.passingPercentage} onChange={(event) => setField("passingPercentage", event.target.value)} /></label>
        <label className={`text-xs font-semibold ${text}`}>Enrollment deadline<input type="date" className={`${input} mt-1`} value={values.enrollmentDeadline} onChange={(event) => setField("enrollmentDeadline", event.target.value)} /></label>
        <label className={`text-xs font-semibold ${text}`}>Completion deadline<input type="date" className={`${input} mt-1`} value={values.completionDeadline} onChange={(event) => setField("completionDeadline", event.target.value)} /></label>
        <label className={`text-xs font-semibold ${text}`}>Prerequisite courses<select multiple className={`${input} mt-1 min-h-20`} value={(values.prerequisites || []).map((item) => item._id || item)} onChange={(event) => setField("prerequisites", [...event.target.selectedOptions].map((option) => option.value))}>{courses.filter((item) => item._id !== course?._id).map((item) => <option key={item._id} value={item._id}>{item.courseId} · {item.title}</option>)}</select></label>
        <label className={`text-xs font-semibold ${text}`}>Assign departments<select multiple className={`${input} mt-1 min-h-20`} value={values.assignedDepartments || []} onChange={(event) => setField("assignedDepartments", [...event.target.selectedOptions].map((option) => option.value))}>{departments.map((item) => <option key={item._id} value={item.name}>{item.name}</option>)}</select></label>
        <label className={`text-xs font-semibold ${text}`}>Assign employees<select multiple className={`${input} mt-1 min-h-20`} value={(values.assignedEmployees || []).map((item) => item._id || item)} onChange={(event) => setField("assignedEmployees", [...event.target.selectedOptions].map((option) => option.value))}>{employees.map((item) => <option key={item._id} value={item._id}>{item.name} · {item.employeeId}</option>)}</select></label>
        <label className={`text-xs font-semibold ${text}`}>Skills covered<input className={`${input} mt-1`} value={Array.isArray(values.skillsCovered) ? values.skillsCovered.join(", ") : values.skillsCovered} onChange={(event) => setField("skillsCovered", event.target.value)} placeholder="React, accessibility" /></label>
        <label className={`text-xs font-semibold ${text}`}>Thumbnail image<input type="file" accept="image/png,image/jpeg,image/webp" className={`${input} mt-1`} onChange={(event) => setThumbnail(event.target.files?.[0] || null)} /></label>
        <label className={`text-xs font-semibold ${text}`}>External thumbnail URL<input type="url" className={`${input} mt-1`} value={values.thumbnailUrl || ""} onChange={(event) => setField("thumbnailUrl", event.target.value)} placeholder="https://..." /></label>
        <label className={`text-xs font-semibold md:col-span-2`}>Description<textarea rows="3" maxLength={5000} className={`${input} mt-1`} value={values.description} onChange={(event) => setField("description", event.target.value)} /></label>
        <label className={`text-xs font-semibold md:col-span-2`}>Learning objectives (one per line)<textarea rows="3" className={`${input} mt-1`} value={Array.isArray(values.objectives) ? values.objectives.join("\n") : values.objectives} onChange={(event) => setField("objectives", event.target.value)} /></label>
      </section>

      <div className="flex flex-wrap gap-4 text-xs font-medium">
        {[
          ["mandatory", "Mandatory training"],
          ["certificateAvailable", "Issue certificate"],
          ["allowSelfEnrollment", "Allow self-enrollment"],
          ["enrollmentApprovalRequired", "Require enrollment approval"],
          ["sequentialLearning", "Sequential learning"]
        ].map(([field, label]) => (
          <label key={field} className="flex items-center gap-2">
            <input type="checkbox" checked={Boolean(values[field])} onChange={(event) => setField(field, event.target.checked)} />
            {label}
          </label>
        ))}
        <label className="flex items-center gap-2">Certificate validity (days)
          <input type="number" min="0" max="36500" className={`${input} w-28`} value={values.certificateValidityDays || 0} onChange={(event) => setField("certificateValidityDays", event.target.value)} />
        </label>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div><h3 className="font-bold">Curriculum</h3><p className="text-xs text-slate-500">Reorder modules and lessons with keyboard or drag controls.</p></div>
        <button type="button" className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700" onClick={() => setField("modules", [...values.modules, createModule(values.modules.length)])}><Plus size={14} />Add module</button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (!over) return
          setField("modules", moveItem(values.modules, String(active.id), String(over.id), "module"))
        }}
      >
        <SortableContext items={values.modules.map((module, index) => `module-${module._id || module._localId || index}`)} strategy={verticalListSortingStrategy}>
          <div className="space-y-3">
            {values.modules.map((module, moduleIndex) => {
              const moduleId = `module-${module._id || module._localId || moduleIndex}`
              return (
                <SortableItem key={moduleId} id={moduleId} darkMode={darkMode}>
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-2">
                      <input aria-label="Module title" required maxLength={160} className={input} value={module.title} onChange={(event) => updateModule(moduleIndex, { title: event.target.value })} placeholder={`Module ${moduleIndex + 1}`} />
                      <button type="button" onClick={() => window.confirm("Delete this module and all of its lessons?") && setField("modules", values.modules.filter((_, index) => index !== moduleIndex))} className="rounded-lg p-2 text-rose-500" aria-label="Delete module"><Trash2 size={16} /></button>
                    </div>
                    <input aria-label="Module description" className={input} value={module.description || ""} onChange={(event) => updateModule(moduleIndex, { description: event.target.value })} placeholder="Module overview" />
                    <div className="space-y-3 border-l-2 border-blue-500/30 pl-3">
                      {module.chapters.map((chapter, chapterIndex) => (
                        <div key={chapter._id || chapter._localId || chapterIndex} className="space-y-2">
                          <div className="flex gap-2">
                            <input required maxLength={160} className={input} value={chapter.title} onChange={(event) => updateChapter(moduleIndex, chapterIndex, { title: event.target.value })} placeholder="Chapter title" />
                            <button type="button" onClick={() => window.confirm("Delete this chapter and its lessons?") && updateModule(moduleIndex, { chapters: module.chapters.filter((_, index) => index !== chapterIndex) })} className="rounded-lg p-2 text-rose-500" aria-label="Delete chapter"><Trash2 size={16} /></button>
                          </div>
                          <button type="button" className="text-xs font-bold text-blue-600" onClick={() => updateModule(moduleIndex, { chapters: [...module.chapters, { _localId: crypto.randomUUID(), title: `Chapter ${module.chapters.length + 1}`, position: module.chapters.length, lessons: [createLesson()] }] })}>+ Add chapter</button>
                          <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={({ active, over }) => {
                              if (!over) return
                              updateChapter(moduleIndex, chapterIndex, {
                                lessons: moveItem(chapter.lessons, String(active.id), String(over.id), `lesson-${moduleIndex}-${chapterIndex}`)
                              })
                            }}
                          >
                            <SortableContext items={chapter.lessons.map((lesson, lessonIndex) => `lesson-${moduleIndex}-${chapterIndex}-${lesson._id || lesson._localId || lessonIndex}`)} strategy={verticalListSortingStrategy}>
                              <div className="space-y-2">
                                {chapter.lessons.map((lesson, lessonIndex) => {
                                  const lessonPrefix = `lesson-${moduleIndex}-${chapterIndex}`
                                  const lessonId = `${lessonPrefix}-${lesson._id || lesson._localId || lessonIndex}`
                                  return (
                                    <SortableItem key={lessonId} id={lessonId} darkMode={darkMode}>
                                      <div className="flex-1 space-y-2">
                                        <div className="grid gap-2 md:grid-cols-[1fr_180px_110px]">
                                          <input required maxLength={160} className={input} value={lesson.title} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { title: event.target.value })} placeholder="Lesson title" />
                                          <select className={input} value={lesson.type} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { type: event.target.value })}>{["Video", "PDF", "Text Article", "External Learning Link", "Quiz", "Assignment", "Live Training Session"].map((type) => <option key={type}>{type}</option>)}</select>
                                          <input aria-label="Lesson duration in minutes" type="number" min="0" max="10000" className={input} value={lesson.durationMinutes || 0} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { durationMinutes: Number(event.target.value) })} placeholder="Minutes" />
                                        </div>
                                        <textarea rows="2" maxLength={3000} className={input} value={lesson.description || ""} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { description: event.target.value })} placeholder="Lesson description" />
                                        {lesson.type === "Video" && <input type="url" className={input} value={lesson.videoUrl || ""} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { videoUrl: event.target.value })} placeholder="Authorized HTTPS YouTube URL" />}
                                        {lesson.type === "External Learning Link" && <input type="url" className={input} value={lesson.externalUrl || ""} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { externalUrl: event.target.value })} placeholder="HTTPS learning URL" />}
                                        {lesson.type === "Text Article" && <textarea rows="3" maxLength={20000} className={input} value={lesson.content || ""} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { content: event.target.value })} placeholder="Lesson content" />}
                                        {["PDF", "Video", "Text Article"].includes(lesson.type) && <label className="block text-xs font-semibold">Lesson resource (private upload)<input type="file" accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp,.mp4,.webm" className={`${input} mt-1`} onChange={(event) => setLessonFiles((current) => ({ ...current, [lesson._localId]: event.target.files?.[0] || null }))} /></label>}
                                        {lesson.type === "Quiz" && (
                                          <div className="space-y-2 rounded-xl bg-blue-50/70 p-3 text-slate-700">
                                            <div className="grid gap-2 md:grid-cols-3">
                                              <input className={input} value={lesson.quiz?.title || ""} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { quiz: { ...lesson.quiz, title: event.target.value } })} placeholder="Quiz title" />
                                              <input type="number" min="0" max="100" className={input} value={lesson.quiz?.passingPercentage ?? 70} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { quiz: { ...lesson.quiz, passingPercentage: Number(event.target.value) } })} aria-label="Quiz pass percentage" />
                                              <input type="number" min="0" max="600" className={input} value={lesson.quiz?.timeLimitMinutes || 0} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { quiz: { ...lesson.quiz, timeLimitMinutes: Number(event.target.value) } })} aria-label="Quiz time limit in minutes" />
                                            <input type="number" min="1" max="20" className={input} value={lesson.quiz?.maximumAttempts || 3} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { quiz: { ...lesson.quiz, maximumAttempts: Number(event.target.value) } })} aria-label="Maximum quiz attempts" />
                                            <select className={input} value={lesson.quiz?.resultVisibility || "Immediately"} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { quiz: { ...lesson.quiz, resultVisibility: event.target.value } })}>{["Immediately", "After Course Completion", "After Deadline"].map((item) => <option key={item}>{item}</option>)}</select>
                                            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={Boolean(lesson.quiz?.negativeMarking)} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { quiz: { ...lesson.quiz, negativeMarking: event.target.checked } })} />Negative marking</label>
                                            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={Boolean(lesson.quiz?.randomizeQuestions)} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { quiz: { ...lesson.quiz, randomizeQuestions: event.target.checked } })} />Randomize questions</label>
                                            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={Boolean(lesson.quiz?.randomizeAnswers)} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { quiz: { ...lesson.quiz, randomizeAnswers: event.target.checked } })} />Randomize answers</label>
                                            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={lesson.quiz?.allowRetake !== false} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { quiz: { ...lesson.quiz, allowRetake: event.target.checked } })} />Allow retakes</label>
                                            </div>
                                            {(lesson.quiz?.questions || []).map((question, questionIndex) => (
                                              <div key={question._id || questionIndex} className="grid gap-2 rounded-lg border border-blue-100 p-2 md:grid-cols-2">
                                                <input className={input} value={question.prompt} onChange={(event) => updateQuestion(moduleIndex, chapterIndex, lessonIndex, questionIndex, { prompt: event.target.value })} placeholder="Question" />
                                                <select className={input} value={question.type} onChange={(event) => updateQuestion(moduleIndex, chapterIndex, lessonIndex, questionIndex, { type: event.target.value, options: event.target.value === "True or False" ? ["True", "False"] : question.options, correctOptions: [0] })}>{["Single Choice", "Multiple Choice", "True or False", "Short Answer"].map((type) => <option key={type}>{type}</option>)}</select>
                                                {question.type !== "Short Answer" && <>
                                                  <textarea className={input} rows="2" value={(question.options || []).join("\n")} onChange={(event) => updateQuestion(moduleIndex, chapterIndex, lessonIndex, questionIndex, { options: event.target.value.split("\n") })} placeholder="One answer option per line" />
                                                  <input className={input} value={(question.correctOptions || []).join(",")} onChange={(event) => updateQuestion(moduleIndex, chapterIndex, lessonIndex, questionIndex, { correctOptions: event.target.value.split(",").map(Number).filter(Number.isInteger) })} placeholder="Correct option indexes (0-based)" />
                                                </>}
                                                {question.type === "Short Answer" && <input className={input} value={question.correctText || ""} onChange={(event) => updateQuestion(moduleIndex, chapterIndex, lessonIndex, questionIndex, { correctText: event.target.value })} placeholder="Private grading key" />}
                                                <button type="button" className="text-left text-xs font-bold text-rose-600" onClick={() => {
                                                  const questions = lesson.quiz.questions.filter((_, index) => index !== questionIndex)
                                                  updateLesson(moduleIndex, chapterIndex, lessonIndex, { quiz: { ...lesson.quiz, questions } })
                                                }}>Remove question</button>
                                              </div>
                                            ))}
                                            <button type="button" className="text-xs font-bold text-blue-700" onClick={() => addQuestion(moduleIndex, chapterIndex, lessonIndex)}>+ Add quiz question</button>
                                          </div>
                                        )}
                                        {lesson.type === "Assignment" && (
                                          <div className="grid gap-2 md:grid-cols-2">
                                            <input className={input} value={lesson.assignment?.title || ""} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { assignment: { ...lesson.assignment, title: event.target.value } })} placeholder="Assignment title" />
                                            <input type="number" min="1" max="10000" className={input} value={lesson.assignment?.maximumMarks || 100} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { assignment: { ...lesson.assignment, maximumMarks: Number(event.target.value) } })} aria-label="Assignment maximum marks" />
                                            <input type="datetime-local" className={input} value={lesson.assignment?.dueDate ? new Date(lesson.assignment.dueDate).toISOString().slice(0, 16) : ""} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { assignment: { ...lesson.assignment, dueDate: event.target.value } })} aria-label="Assignment due date" />
                                            <textarea className={input} rows="2" value={lesson.assignment?.instructions || ""} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { assignment: { ...lesson.assignment, instructions: event.target.value } })} placeholder="Assignment instructions" />
                                            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={lesson.assignment?.allowResubmission !== false} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { assignment: { ...lesson.assignment, allowResubmission: event.target.checked } })} />Allow resubmission</label>
                                            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={Boolean(lesson.assignment?.allowLateSubmission)} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { assignment: { ...lesson.assignment, allowLateSubmission: event.target.checked } })} />Allow late submission</label>
                                          </div>
                                        )}
                                        <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={lesson.mandatory !== false} onChange={(event) => updateLesson(moduleIndex, chapterIndex, lessonIndex, { mandatory: event.target.checked })} />Mandatory for completion</label>
                                        <button type="button" className="text-xs font-semibold text-rose-600" onClick={() => removeLesson(moduleIndex, chapterIndex, lessonIndex)}>Remove lesson</button>
                                      </div>
                                    </SortableItem>
                                  )
                                })}
                              </div>
                            </SortableContext>
                          </DndContext>
                          <button type="button" className="mt-2 text-xs font-bold text-blue-600" onClick={() => updateChapter(moduleIndex, chapterIndex, { lessons: [...chapter.lessons, createLesson(chapter.lessons.length)] })}>+ Add lesson</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </SortableItem>
              )
            })}
          </div>
        </SortableContext>
      </DndContext>

      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
        <button type="button" onClick={onCancel} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button>
        <button disabled={saving} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving…" : "Save draft"}</button>
      </div>
    </form>
  )
}

export default LearningCourseBuilder
