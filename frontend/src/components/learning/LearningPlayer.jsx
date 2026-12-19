import { useEffect, useMemo, useRef, useState } from "react"
import { Bookmark, CheckCircle2, ChevronLeft, ChevronRight, Clock3, FileText, PlayCircle, Send, X } from "lucide-react"
import toast from "react-hot-toast"
import api from "../../services/api"

function flattenCourse(course) {
  return (course.modules || []).flatMap((module) =>
    (module.chapters || []).flatMap((chapter) =>
      (chapter.lessons || []).map((lesson) => ({ ...lesson, moduleTitle: module.title, chapterTitle: chapter.title }))
    )
  )
}

function getVideoEmbedUrl(value) {
  try {
    const url = new URL(value)
    if (["youtube.com", "www.youtube.com", "www.youtube-nocookie.com"].includes(url.hostname)) {
      const videoId = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).at(-1)
      return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`
    }
    if (["youtu.be", "www.youtu.be"].includes(url.hostname)) {
      return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(url.pathname.split("/").filter(Boolean)[0] || "")}`
    }
    if (url.hostname === "vimeo.com" || url.hostname === "www.vimeo.com" || url.hostname === "player.vimeo.com") {
      const videoId = url.pathname.split("/").filter(Boolean).at(-1)
      return `https://player.vimeo.com/video/${encodeURIComponent(videoId)}`
    }
  } catch {
    return ""
  }
  return ""
}

function LearningPlayer({ course, enrollment: initialEnrollment, darkMode, onClose, onUpdated }) {
  const [enrollment, setEnrollment] = useState(initialEnrollment)
  const lessons = useMemo(() => flattenCourse(course), [course])
  const [selectedId, setSelectedId] = useState(() => String(lessons[0]?._id || ""))
  const [activeAttempt, setActiveAttempt] = useState(null)
  const [answers, setAnswers] = useState({})
  const [assignmentText, setAssignmentText] = useState("")
  const [assignmentFile, setAssignmentFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [quizPassed, setQuizPassed] = useState(false)
  const [assignmentPassed, setAssignmentPassed] = useState(false)
  const lastSentAt = useRef(Date.now())
  const currentLesson = lessons.find((lesson) => String(lesson._id) === selectedId) || lessons[0]
  const progressByLesson = new Map((enrollment.lessonProgress || []).map((item) => [String(item.lesson), item]))
  const currentProgress = currentLesson ? progressByLesson.get(String(currentLesson._id)) : null
  const completed = Boolean(currentProgress?.completedAt)
  const dark = darkMode ? "border-slate-700 bg-[#152238] text-slate-100" : "border-slate-200 bg-white text-slate-800"
  const field = `w-full rounded-xl border px-3 py-2 text-sm outline-none focus:border-blue-500 ${darkMode ? "border-slate-600 bg-slate-900 text-slate-100" : "border-slate-200 bg-white text-slate-800"}`

  useEffect(() => {
    setEnrollment(initialEnrollment)
  }, [initialEnrollment])

  useEffect(() => {
    let active = true
    setQuizPassed(false)
    setAssignmentPassed(false)
    if (currentLesson?.type === "Quiz") {
      api.get(`/learning/enrollments/${enrollment._id}/lessons/${currentLesson._id}/attempts`)
        .then((response) => {
          if (active) setQuizPassed((response.data.attempts || []).some((attempt) => attempt.passed === true))
        })
        .catch((error) => toast.error(error.response?.data?.message || "Quiz attempts could not be loaded"))
    }
    if (currentLesson?.type === "Assignment") {
      api.get("/learning/assignments", { params: { status: "Graded", limit: 100 } })
        .then((response) => {
          const submission = (response.data.submissions || []).find((item) =>
            String(item.lesson) === String(currentLesson._id) &&
            String(item.course?._id || item.course) === String(course._id) &&
            String(item.employee?._id || item.employee || enrollment.employee) === String(enrollment.employee?._id || enrollment.employee)
          )
          if (active) {
            setAssignmentPassed(Boolean(submission &&
              submission.marks >= currentLesson.assignment.maximumMarks * course.passingPercentage / 100))
          }
        })
        .catch((error) => toast.error(error.response?.data?.message || "Assignment status could not be loaded"))
    }
    return () => { active = false }
  }, [course._id, course.passingPercentage, currentLesson, enrollment._id, enrollment.employee])

  useEffect(() => {
    if (currentLesson?.type !== "Video" || completed) return undefined
    const timer = window.setInterval(() => setElapsedSeconds((value) => value + 15), 15000)
    return () => window.clearInterval(timer)
  }, [currentLesson, completed])

  useEffect(() => {
    if (!currentLesson || currentLesson.type !== "Video" || elapsedSeconds === 0 || elapsedSeconds % 15 !== 0) return
    const now = Date.now()
    if (now - lastSentAt.current < 12000) return
    lastSentAt.current = now
    api.patch(`/learning/enrollments/${enrollment._id}/progress`, {
      lessonId: currentLesson._id,
      playbackPositionSeconds: elapsedSeconds
    }).then((response) => {
      setEnrollment(response.data.enrollment)
      onUpdated?.()
    }).catch(() => {
      toast.error("Video progress could not be saved")
    })
  }, [elapsedSeconds, currentLesson, enrollment._id, onUpdated])

  async function saveProgress(data) {
    setSaving(true)
    try {
      const response = await api.patch(`/learning/enrollments/${enrollment._id}/progress`, {
        lessonId: currentLesson._id,
        ...data
      })
      setEnrollment(response.data.enrollment)
      onUpdated?.()
      return true
    } catch (error) {
      toast.error(error.response?.data?.message || "Progress could not be saved")
      return false
    } finally {
      setSaving(false)
    }
  }

  async function startQuiz() {
    setSaving(true)
    try {
      const response = await api.post(`/learning/enrollments/${enrollment._id}/lessons/${currentLesson._id}/quiz/start`)
      setActiveAttempt({ ...response.data.attempt, questions: response.data.questions })
      const restored = Object.fromEntries((response.data.attempt.responses || []).map((item) => [item.question, item.answer]))
      setAnswers(restored)
    } catch (error) {
      toast.error(error.response?.data?.message || "Quiz could not be started")
    } finally {
      setSaving(false)
    }
  }

  async function submitQuiz(event) {
    event.preventDefault()
    if (!activeAttempt) return
    setSaving(true)
    try {
      const response = await api.post(`/learning/quiz-attempts/${activeAttempt._id}/submit`, {
        answers: Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer }))
      })
      if (response.data.resultHidden) {
        toast.success("Your quiz was submitted for grading")
      } else {
        toast.success(`Quiz submitted · ${response.data.attempt.percentage}%`)
      }
      setActiveAttempt(null)
      await saveProgress({ markComplete: true })
    } catch (error) {
      toast.error(error.response?.data?.message || "Quiz could not be submitted")
    } finally {
      setSaving(false)
    }
  }

  async function submitAssignment(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const data = new FormData()
      if (assignmentText.trim()) data.append("text", assignmentText.trim())
      if (assignmentFile) data.append("file", assignmentFile)
      await api.post(`/learning/enrollments/${enrollment._id}/lessons/${currentLesson._id}/assignment`, data)
      toast.success("Assignment submitted for review")
      setAssignmentText("")
      setAssignmentFile(null)
      onUpdated?.()
    } catch (error) {
      toast.error(error.response?.data?.message || "Assignment could not be submitted")
    } finally {
      setSaving(false)
    }
  }

  async function downloadLessonResource(resource) {
    try {
      const response = await api.get(`/learning/courses/${course._id}/resources/${encodeURIComponent(resource.key)}`, { responseType: "blob" })
      const url = URL.createObjectURL(response.data)
      const link = document.createElement("a")
      link.href = url
      link.download = resource.name
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error(error.response?.data?.message || "Lesson resource could not be downloaded")
    }
  }

  async function moveLesson(direction) {
    const index = lessons.findIndex((lesson) => String(lesson._id) === String(currentLesson?._id))
    const next = lessons[index + direction]
    if (next) {
      setSelectedId(String(next._id))
      setActiveAttempt(null)
      setElapsedSeconds(0)
    }
  }

  if (!currentLesson) {
    return <div className={`rounded-2xl border p-8 text-center ${dark}`}><p>This course does not have any lessons yet.</p><button className="mt-4 text-sm text-blue-500" onClick={onClose}>Close</button></div>
  }

  const currentIndex = lessons.findIndex((lesson) => String(lesson._id) === String(currentLesson._id))
  const coursePercent = enrollment.progressPercentage || 0

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-2 backdrop-blur-sm sm:p-5`} role="dialog" aria-modal="true" aria-label={`${course.title} learning player`}>
      <div className={`flex max-h-[95vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${dark}`}>
        <header className="flex items-center justify-between gap-4 border-b border-slate-700/40 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-500">{course.courseId} · {course.category}</p>
            <h2 className="truncate text-lg font-bold">{course.title}</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden w-44 sm:block">
              <div className="mb-1 flex justify-between text-xs"><span>Course progress</span><span>{coursePercent}%</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-blue-600" style={{ width: `${coursePercent}%` }} /></div>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-slate-100/10" aria-label="Close learning player"><X size={20} /></button>
          </div>
        </header>
        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="border-b border-slate-700/40 p-3 lg:border-b-0 lg:border-r">
            <div className="mb-2 flex items-center gap-2 px-2 text-xs font-bold uppercase tracking-wide text-slate-500"><PlayCircle size={15} />Course content</div>
            <div className="space-y-1">
              {lessons.map((lesson, index) => {
                const isDone = Boolean(progressByLesson.get(String(lesson._id))?.completedAt)
                return (
                  <button key={lesson._id} onClick={() => { setSelectedId(String(lesson._id)); setActiveAttempt(null); setElapsedSeconds(0) }} className={`flex w-full items-start gap-2 rounded-xl p-3 text-left text-sm ${String(lesson._id) === String(currentLesson._id) ? "bg-blue-600 text-white" : darkMode ? "hover:bg-slate-800" : "hover:bg-slate-100"}`}>
                    {isDone ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" /> : <span className="mt-0.5 w-4 shrink-0 text-center text-xs opacity-60">{index + 1}</span>}
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{lesson.title}</span><span className="mt-1 flex items-center gap-1 text-[11px] opacity-70"><Clock3 size={12} />{lesson.durationMinutes || 0} min · {lesson.type}</span></span>
                  </button>
                )
              })}
            </div>
          </aside>
          <main className="min-w-0 p-4 sm:p-7">
            <div className="mb-5 text-xs text-slate-500">{currentLesson.moduleTitle} / {currentLesson.chapterTitle}</div>
            <h3 className="mb-3 text-2xl font-bold">{currentLesson.title}</h3>
            {currentLesson.description && <p className="mb-5 text-sm leading-6 text-slate-500">{currentLesson.description}</p>}

            {currentLesson.type === "Video" && (
              <div className="mb-5 overflow-hidden rounded-2xl bg-slate-950">
                <iframe title={currentLesson.title} src={getVideoEmbedUrl(currentLesson.videoUrl)} className="aspect-video w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                <p className="px-4 py-2 text-xs text-slate-300">Stay on this lesson while watching. Playback activity is recorded automatically.</p>
              </div>
            )}
            {currentLesson.type === "PDF" && (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
                <FileText className="mx-auto mb-2 text-blue-500" />
                <p className="text-sm text-slate-500">PDF materials are available in course resources.</p>
                {(currentLesson.resources || []).map((resource) => <button key={resource._id || resource.key} onClick={() => downloadLessonResource(resource)} className="mt-3 block text-sm font-semibold text-blue-600">{resource.name}</button>)}
              </div>
            )}
            {currentLesson.type === "Text Article" && <article className={`mb-5 whitespace-pre-wrap rounded-2xl p-5 text-sm leading-7 ${darkMode ? "bg-slate-900/70" : "bg-slate-50"}`}>{currentLesson.content || "No lesson content was added."}</article>}
            {currentLesson.type === "External Learning Link" && <a className="mb-5 inline-flex rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white" href={currentLesson.externalUrl} target="_blank" rel="noopener noreferrer">Open learning resource</a>}

            {currentLesson.type === "Quiz" && (
              <section className={`mb-5 rounded-2xl border p-5 ${darkMode ? "border-slate-700 bg-slate-900/40" : "border-slate-200 bg-slate-50"}`}>
                {!activeAttempt ? (
                  <div><h4 className="font-bold">{currentLesson.quiz?.title || "Knowledge check"}</h4><p className="my-2 text-sm text-slate-500">{currentLesson.quiz?.instructions || "Answer the questions below to check your understanding."}</p><button type="button" disabled={saving} onClick={startQuiz} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? "Starting..." : "Start quiz"}</button></div>
                ) : (
                  <form onSubmit={submitQuiz} className="space-y-4">
                    {(activeAttempt.questions || []).map((question, index) => (
                      <fieldset key={question.question} className="rounded-xl border border-slate-200/50 p-4">
                        <legend className="px-2 text-sm font-semibold">{index + 1}. {question.prompt}</legend>
                        {question.type === "Short Answer" ? (
                          <textarea required rows="4" className={field} value={answers[question.question] || ""} onChange={(event) => setAnswers((current) => ({ ...current, [question.question]: event.target.value }))} />
                        ) : (question.options || []).map((option, optionIndex) => (
                          <label key={`${question.question}-${optionIndex}`} className="flex items-center gap-2 py-1.5 text-sm">
                            <input type={question.type === "Multiple Choice" ? "checkbox" : "radio"} name={`question-${question.question}`} checked={question.type === "Multiple Choice" ? (answers[question.question] || []).includes(optionIndex) : answers[question.question] === optionIndex} onChange={(event) => setAnswers((current) => ({
                              ...current,
                              [question.question]: question.type === "Multiple Choice"
                                ? event.target.checked
                                  ? [...(current[question.question] || []), optionIndex]
                                  : (current[question.question] || []).filter((item) => item !== optionIndex)
                                : optionIndex
                            }))} />
                            {option}
                          </label>
                        ))}
                      </fieldset>
                    ))}
                    <button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"><Send size={15} />Submit quiz</button>
                  </form>
                )}
              </section>
            )}

            {currentLesson.type === "Assignment" && (
              <form onSubmit={submitAssignment} className={`mb-5 space-y-3 rounded-2xl border p-5 ${darkMode ? "border-slate-700 bg-slate-900/40" : "border-slate-200 bg-slate-50"}`}>
                <h4 className="font-bold">{currentLesson.assignment?.title || "Assignment"}</h4>
                <p className="text-sm text-slate-500">{currentLesson.assignment?.instructions}</p>
                {currentLesson.assignment?.allowedTypes?.includes("Text") && <textarea rows="5" className={field} value={assignmentText} onChange={(event) => setAssignmentText(event.target.value)} placeholder="Write your response..." />}
                {currentLesson.assignment?.allowedTypes?.includes("File") && <input type="file" accept={(currentLesson.assignment.allowedExtensions || []).join(",")} onChange={(event) => setAssignmentFile(event.target.files?.[0] || null)} className={field} />}
                <button disabled={saving} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? "Submitting..." : "Submit assignment"}</button>
              </form>
            )}

            <div className="mb-6 flex flex-wrap items-center gap-2">
              <button type="button" disabled={saving || completed || (currentLesson.type === "Quiz" && !quizPassed) || (currentLesson.type === "Assignment" && !assignmentPassed)} onClick={() => saveProgress({ markComplete: true })} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"><CheckCircle2 size={16} />{completed ? "Completed" : currentLesson.type === "Quiz" && !quizPassed ? "Pass quiz to complete" : currentLesson.type === "Assignment" && !assignmentPassed ? "Pass assignment to complete" : "Mark complete"}</button>
              <button type="button" disabled={saving} onClick={() => saveProgress({ bookmarked: !currentProgress?.bookmarked })} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold ${darkMode ? "border-slate-600" : "border-slate-200"}`}><Bookmark size={15} />{currentProgress?.bookmarked ? "Bookmarked" : "Bookmark"}</button>
            </div>
            <label className="block text-xs font-semibold text-slate-500">Private learning notes<textarea rows="3" maxLength="5000" className={`${field} mt-2`} value={currentProgress?.notes || ""} onChange={(event) => setEnrollment((current) => ({
              ...current,
              lessonProgress: [...(current.lessonProgress || []).filter((item) => String(item.lesson) !== String(currentLesson._id)), { ...(currentProgress || {}), lesson: currentLesson._id, notes: event.target.value }]
            }))} onBlur={(event) => saveProgress({ notes: event.target.value })} placeholder="Notes are visible only to you." /></label>
            <div className="mt-6 flex justify-between border-t border-slate-700/30 pt-4">
              <button type="button" disabled={currentIndex <= 0} onClick={() => moveLesson(-1)} className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 disabled:opacity-40"><ChevronLeft size={17} />Previous</button>
              <button type="button" disabled={currentIndex >= lessons.length - 1} onClick={() => moveLesson(1)} className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 disabled:opacity-40">Next<ChevronRight size={17} /></button>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

export default LearningPlayer
