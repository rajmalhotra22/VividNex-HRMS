const COURSE_STATUSES = ["Draft", "Published", "Archived"]
const COURSE_DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"]
const QUIZ_QUESTION_TYPES = ["Single Choice", "Multiple Choice", "True or False", "Short Answer"]
const FILE_EXTENSIONS = [".pdf", ".doc", ".docx", ".txt", ".png", ".jpg", ".jpeg"]

function isValidDate(value) {
  if (!value) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime())
}

function flattenLessons(course) {
  return (course?.modules || []).flatMap((module) =>
    (module.chapters || []).flatMap((chapter) => chapter.lessons || [])
  )
}

function validateCourseInput(body) {
  if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 180) {
    return "Enter a course title up to 180 characters"
  }
  if (typeof body.category !== "string" || !body.category.trim() || body.category.trim().length > 100) {
    return "Select a course category"
  }
  if (!COURSE_DIFFICULTIES.includes(body.difficulty)) return "Select a valid course difficulty"
  if (!Number.isFinite(Number(body.durationMinutes)) ||
      Number(body.durationMinutes) < 1 || Number(body.durationMinutes) > 100000) {
    return "Course duration must be between 1 and 100000 minutes"
  }
  if (body.status !== undefined && !COURSE_STATUSES.includes(body.status)) {
    return "Select a valid course status"
  }
  if (body.passingPercentage !== undefined &&
      (!Number.isFinite(Number(body.passingPercentage)) ||
       Number(body.passingPercentage) < 0 || Number(body.passingPercentage) > 100)) {
    return "Passing percentage must be between 0 and 100"
  }
  if (body.enrollmentDeadline && !isValidDate(body.enrollmentDeadline)) {
    return "Select a valid enrollment deadline"
  }
  if (body.completionDeadline && !isValidDate(body.completionDeadline)) {
    return "Select a valid completion deadline"
  }
  if (body.enrollmentDeadline && body.completionDeadline &&
      new Date(body.completionDeadline) < new Date(body.enrollmentDeadline)) {
    return "Completion deadline cannot be before enrollment deadline"
  }
  if (body.prerequisites !== undefined && !Array.isArray(body.prerequisites)) {
    return "Course prerequisites must be a list"
  }
  if (body.modules !== undefined && !Array.isArray(body.modules)) {
    return "Course modules must be a list"
  }
  if ((body.modules || []).length > 100) return "A course can contain at most 100 modules"
  for (const module of body.modules || []) {
    if (!module || typeof module.title !== "string" || !module.title.trim() ||
        !Array.isArray(module.chapters) || module.chapters.length > 100) {
      return "Every module needs a title and a valid chapter list"
    }
    for (const chapter of module.chapters) {
      if (!chapter || typeof chapter.title !== "string" || !chapter.title.trim() ||
          !Array.isArray(chapter.lessons) || chapter.lessons.length > 200) {
        return "Every chapter needs a title and a valid lesson list"
      }
      for (const lesson of chapter.lessons) {
        if (!lesson || typeof lesson.title !== "string" || !lesson.title.trim() ||
            !["Video", "PDF", "Text Article", "External Learning Link", "Quiz", "Assignment", "Live Training Session"].includes(lesson.type)) {
          return "Every lesson needs a title and a supported lesson type"
        }
        if (lesson.videoUrl && !isAuthorizedVideoUrl(lesson.videoUrl)) {
          return "Use a valid HTTPS video URL from an approved video provider"
        }
        if (lesson.type === "Video" && Number(lesson.durationMinutes || 0) <= 0) {
          return "Video lessons need a positive duration"
        }
        if (lesson.externalUrl && !isHttpsUrl(lesson.externalUrl)) {
          return "External learning links must use HTTPS"
        }
        if (lesson.durationMinutes !== undefined &&
            (!Number.isFinite(Number(lesson.durationMinutes)) ||
             Number(lesson.durationMinutes) < 0 || Number(lesson.durationMinutes) > 10000)) {
          return "Lesson duration must be between 0 and 10000 minutes"
        }
        const questions = lesson.quiz?.questions || []
        if (questions.length > 100) return "A quiz can contain at most 100 questions"
        for (const question of questions) {
          if (!question || typeof question.prompt !== "string" || !question.prompt.trim() ||
              !QUIZ_QUESTION_TYPES.includes(question.type)) {
            return "Each quiz question needs a prompt and supported question type"
          }
          if (question.type !== "Short Answer" &&
              (!Array.isArray(question.options) || question.options.length < 2 ||
               question.options.some((option) => typeof option !== "string" || !option.trim()))) {
            return "Choice questions need at least two answer options"
          }
          if (question.type !== "Short Answer" &&
              (!Array.isArray(question.correctOptions) || question.correctOptions.length === 0 ||
               question.correctOptions.some((index) =>
                 !Number.isInteger(Number(index)) || Number(index) < 0 || Number(index) >= question.options.length))) {
            return "Choose at least one valid correct answer"
          }
          if (question.type === "Short Answer" &&
              (typeof question.correctText !== "string" || !question.correctText.trim())) {
            return "Short-answer questions need an instructor grading key"
          }
        }
      }
    }
  }
  return null
}

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === "https:"
  } catch {
    return false
  }
}

function isAuthorizedVideoUrl(value) {
  if (!isHttpsUrl(value)) return false
  try {
    const host = new URL(value).hostname.toLowerCase()
    return host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "youtu.be" ||
      host === "www.youtube-nocookie.com" ||
      host === "vimeo.com" ||
      host === "www.vimeo.com" ||
      host === "player.vimeo.com"
  } catch {
    return false
  }
}

function canAccessCourse(user, course) {
  if (!user || !course) return false
  if (["Admin", "HR"].includes(user.role)) return true
  if (course.status !== "Published") return false
  const hasEmployeeAssignments = Boolean(course.assignedEmployees?.length)
  const hasDepartmentAssignments = Boolean(course.assignedDepartments?.length)
  const assignedToEmployee = course.assignedEmployees?.some((id) => String(id) === String(user._id))
  const assignedToDepartment = course.assignedDepartments?.includes(user.department)
  if (hasEmployeeAssignments || hasDepartmentAssignments) {
    return Boolean(assignedToEmployee || assignedToDepartment)
  }
  return Boolean(course.allowSelfEnrollment)
}

function canEnroll(course, completedCourseIds = [], now = new Date()) {
  if (!course || course.status !== "Published") return false
  if (course.enrollmentDeadline && new Date(course.enrollmentDeadline) < new Date(now)) return false
  return (course.prerequisites || []).every((prerequisite) =>
    completedCourseIds.some((id) => String(id) === String(prerequisite._id || prerequisite))
  )
}

function calculateCourseProgress(course, completedLessonIds = []) {
  const allLessons = flattenLessons(course)
  const mandatoryLessons = allLessons.filter((lesson) => lesson.mandatory)
  const requiredLessons = mandatoryLessons.length ? mandatoryLessons : allLessons
  if (!requiredLessons.length) return 0
  const complete = requiredLessons.filter((lesson) =>
    completedLessonIds.some((id) => String(id) === String(lesson._id))
  ).length
  return Math.round(complete / requiredLessons.length * 100)
}

function areCourseRequirementsComplete(course, enrollment, quizAttempts = [], submissions = []) {
  const lessons = flattenLessons(course)
  const completedLessons = new Set(
    (enrollment.lessonProgress || [])
      .filter((progress) => progress.completedAt)
      .map((progress) => String(progress.lesson))
  )
  const mandatoryLessons = lessons.filter((lesson) => lesson.mandatory)
  const requiredLessons = (mandatoryLessons.length ? mandatoryLessons : lessons)
    .filter((lesson) => !["Quiz", "Assignment"].includes(lesson.type))
  if (requiredLessons.some((lesson) => !completedLessons.has(String(lesson._id)))) return false

  const requiredQuizzes = lessons.filter((lesson) =>
    lesson.type === "Quiz" && lesson.mandatory && lesson.quiz?.questions?.length
  )
  for (const lesson of requiredQuizzes) {
    const passed = quizAttempts.some((attempt) =>
      String(attempt.lesson) === String(lesson._id) && attempt.passed === true
    )
    if (!passed) return false
  }

  const requiredAssignments = lessons.filter((lesson) =>
    lesson.type === "Assignment" && lesson.mandatory && lesson.assignment?.required !== false
  )
  for (const lesson of requiredAssignments) {
    const submission = submissions.find((item) => String(item.lesson) === String(lesson._id))
    if (!submission || submission.status !== "Graded") return false
  }
  return true
}

function gradeQuiz(questions, responses, { negativeMarking = false, passingPercentage = 0 } = {}) {
  const responseByQuestion = new Map((responses || []).map((response) =>
    [String(response.question), response.answer]
  ))
  let score = 0
  let totalMarks = 0
  let hasManualQuestions = false
  const results = []
  for (const question of questions || []) {
    const marks = Number(question.marks || 0)
    totalMarks += marks
    const answer = responseByQuestion.get(String(question.question || question._id))
    if (question.type === "Short Answer") {
      hasManualQuestions = true
      results.push({ question: question.question || question._id, answer, manuallyGraded: true })
      continue
    }
    let correct = false
    if (question.type === "True or False") {
      correct = String(answer).toLowerCase() === String(question.correctOptions?.[0] ?? "").toLowerCase()
    } else {
      const selected = (Array.isArray(answer) ? answer : [answer])
        .map(Number).filter(Number.isInteger).sort((a, b) => a - b)
      const expected = [...(question.correctOptions || [])].map(Number).sort((a, b) => a - b)
      correct = selected.length === expected.length &&
        selected.every((option, index) => option === expected[index])
    }
    if (correct) score += marks
    else if (negativeMarking && answer !== undefined && answer !== null) score -= Math.min(marks, marks * 0.25)
    results.push({ question: question.question || question._id, answer, correct })
  }
  score = Math.max(0, score)
  const percentage = totalMarks ? Math.round(score / totalMarks * 10000) / 100 : 0
  return {
    score: Math.round(score * 100) / 100,
    totalMarks: Math.round(totalMarks * 100) / 100,
    percentage,
    passed: !hasManualQuestions && percentage >= Number(passingPercentage),
    manualGradingRequired: hasManualQuestions,
    results
  }
}

function isAttemptExpired(attempt, now = new Date()) {
  return Boolean(attempt?.expiresAt && new Date(now) >= new Date(attempt.expiresAt))
}

function hasSessionConflict(startAt, endAt, existingSessions) {
  const start = new Date(startAt).getTime()
  const end = new Date(endAt).getTime()
  return (existingSessions || []).some((session) =>
    session.status === "Scheduled" &&
    start < new Date(session.endAt).getTime() &&
    end > new Date(session.startAt).getTime()
  )
}

function certificateEligible(course, enrollment, quizAttempts = [], submissions = []) {
  return Boolean(course?.certificateAvailable &&
    enrollment?.status !== "Withdrawn" &&
    areCourseRequirementsComplete(course, enrollment, quizAttempts, submissions))
}

function validateCourseFeedback(body) {
  for (const field of ["courseRating", "instructorRating", "contentRating", "experienceRating"]) {
    if (!Number.isInteger(Number(body[field])) || Number(body[field]) < 1 || Number(body[field]) > 5) {
      return "Course ratings must be whole numbers from 1 to 5"
    }
  }
  if (typeof body.comment !== "string" || body.comment.length > 3000 ||
      typeof body.suggestions !== "string" || body.suggestions.length > 3000) {
    return "Feedback is too long"
  }
  return null
}

module.exports = {
  COURSE_STATUSES,
  COURSE_DIFFICULTIES,
  QUIZ_QUESTION_TYPES,
  FILE_EXTENSIONS,
  isValidDate,
  flattenLessons,
  validateCourseInput,
  isAuthorizedVideoUrl,
  canAccessCourse,
  canEnroll,
  calculateCourseProgress,
  areCourseRequirementsComplete,
  gradeQuiz,
  isAttemptExpired,
  hasSessionConflict,
  certificateEligible,
  validateCourseFeedback
}
