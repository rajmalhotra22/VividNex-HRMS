const test = require("node:test")
const assert = require("node:assert/strict")

const {
  areCourseRequirementsComplete,
  calculateCourseProgress,
  canAccessCourse,
  canEnroll,
  certificateEligible,
  gradeQuiz,
  hasSessionConflict,
  isAttemptExpired,
  isAuthorizedVideoUrl,
  validateCourseFeedback,
  validateCourseInput
} = require("../utils/learningRules")

const lessonId = "lesson-1"
const assignmentId = "lesson-2"

function courseFixture() {
  return {
    status: "Published",
    allowSelfEnrollment: true,
    prerequisites: [],
    certificateAvailable: true,
    modules: [{
      chapters: [{
        lessons: [
          { _id: lessonId, type: "Text Article", mandatory: true },
          {
            _id: assignmentId,
            type: "Assignment",
            mandatory: true,
            assignment: { required: true }
          }
        ]
      }]
    }]
  }
}

test("course validation checks required fields, dates, hierarchy and quiz answer keys", () => {
  const valid = {
    title: "Secure API Design",
    category: "Engineering",
    difficulty: "Intermediate",
    durationMinutes: 90,
    status: "Draft",
    modules: [{
      title: "Foundations",
      chapters: [{
        title: "HTTP",
        lessons: [{
          title: "Methods",
          type: "Quiz",
          quiz: {
            questions: [{
              prompt: "Which method reads a resource?",
              type: "Single Choice",
              options: ["GET", "POST"],
              correctOptions: [0]
            }]
          }
        }]
      }]
    }]
  }
  assert.equal(validateCourseInput(valid), null)
  assert.match(validateCourseInput({ ...valid, completionDeadline: "invalid" }), /deadline/)
  assert.match(validateCourseInput({
    ...valid,
    modules: [{ title: "Module", chapters: [{ title: "Chapter", lessons: [{
      title: "Bad video",
      type: "Video",
      videoUrl: "https://evil.example/watch"
    }] }] }]
  }), /video URL/)
  assert.match(validateCourseInput({
    ...valid,
    modules: [{ title: "Module", chapters: [{ title: "Chapter", lessons: [{
      title: "Bad quiz",
      type: "Quiz",
      quiz: { questions: [{ prompt: "Q?", type: "Single Choice", options: ["A", "B"], correctOptions: [3] }] }
    }] }] }]
  }), /correct answer/)
})

test("course access and enrollment honor publication, assignment, deadline and prerequisites", () => {
  const course = courseFixture()
  assert.equal(canAccessCourse({ _id: "learner-1", role: "Employee", department: "Product" }, course), true)
  assert.equal(canAccessCourse(
    { _id: "learner-1", role: "Employee", department: "Product" },
    { ...course, assignedDepartments: ["Engineering"] }
  ), false)
  assert.equal(canAccessCourse(
    { _id: "learner-1", role: "Employee", department: "Engineering" },
    { ...course, assignedDepartments: ["Engineering"] }
  ), true)
  assert.equal(canAccessCourse({ _id: "learner-1", role: "Employee" }, { ...course, allowSelfEnrollment: false }), false)
  assert.equal(canAccessCourse({ role: "HR" }, { ...course, status: "Draft" }), true)
  assert.equal(canEnroll({ ...course, enrollmentDeadline: "2025-01-01" }, [], new Date("2026-01-01")), false)
  assert.equal(canEnroll({ ...course, prerequisites: ["course-1"] }, []), false)
  assert.equal(canEnroll({ ...course, prerequisites: ["course-1"] }, ["course-1"]), true)
})

test("mandatory progress and completion require lessons, passed quizzes and graded assignments", () => {
  const course = courseFixture()
  const enrollment = { status: "Enrolled", lessonProgress: [{ lesson: lessonId, completedAt: new Date() }] }
  const incompleteSubmission = { lesson: assignmentId, status: "Submitted" }
  assert.equal(calculateCourseProgress(course, [lessonId]), 50)
  assert.equal(areCourseRequirementsComplete(course, enrollment, [], [incompleteSubmission]), false)
  assert.equal(areCourseRequirementsComplete(course, enrollment, [], [{ lesson: assignmentId, status: "Graded" }]), true)
  assert.equal(certificateEligible(course, enrollment, [], [{ lesson: assignmentId, status: "Graded" }]), true)
  assert.equal(certificateEligible({ ...course, certificateAvailable: false }, enrollment, [], []), false)
  const quizCourse = {
    ...course,
    modules: [{
      chapters: [{
        lessons: [{
          _id: "quiz-1",
          type: "Quiz",
          mandatory: true,
          quiz: { questions: [{ prompt: "Question" }] }
        }]
      }]
    }]
  }
  const quizEnrollment = { status: "Enrolled", lessonProgress: [] }
  assert.equal(areCourseRequirementsComplete(quizCourse, quizEnrollment), false)
  assert.equal(areCourseRequirementsComplete(quizCourse, quizEnrollment, [
    { lesson: "quiz-1", passed: true }
  ]), true)
})

test("quiz scoring is server-calculable and supports negative marking and manual grading", () => {
  const questions = [
    { question: "q1", type: "Single Choice", correctOptions: [1], marks: 2 },
    { question: "q2", type: "Short Answer", correctText: "manual rubric", marks: 3 }
  ]
  const result = gradeQuiz(questions, [
    { question: "q1", answer: 0 },
    { question: "q2", answer: "written response" }
  ], { negativeMarking: true, passingPercentage: 60 })
  assert.equal(result.score, 0)
  assert.equal(result.totalMarks, 5)
  assert.equal(result.manualGradingRequired, true)
  assert.equal(result.passed, false)
  assert.equal(isAttemptExpired({ expiresAt: "2026-01-01T00:00:00Z" }, new Date("2026-01-01T00:00:00Z")), true)
})

test("training conflict detection, approved media URLs and feedback validation are constrained", () => {
  assert.equal(isAuthorizedVideoUrl("https://www.youtube.com/watch?v=abc"), true)
  assert.equal(isAuthorizedVideoUrl("http://www.youtube.com/watch?v=abc"), false)
  assert.equal(isAuthorizedVideoUrl("https://evil.example/watch"), false)
  assert.equal(hasSessionConflict("2026-08-01T11:00:00Z", "2026-08-01T12:00:00Z", [
    { status: "Scheduled", startAt: "2026-08-01T10:30:00Z", endAt: "2026-08-01T11:30:00Z" }
  ]), true)
  assert.equal(validateCourseFeedback({
    courseRating: 5, instructorRating: 4, contentRating: 4,
    experienceRating: 5, comment: "", suggestions: ""
  }), null)
  assert.match(validateCourseFeedback({
    courseRating: 6, instructorRating: 4, contentRating: 4,
    experienceRating: 5, comment: "", suggestions: ""
  }), /1 to 5/)
})
