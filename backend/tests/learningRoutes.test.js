const test = require("node:test")
const assert = require("node:assert/strict")
const learningController = require("../controllers/learningController")
const learningRoutes = require("../routes/learningRoutes")
const learningPublicRoutes = require("../routes/learningPublicRoutes")

test("every protected Learning route has a registered controller handler", () => {
  const missing = []
  for (const layer of learningRoutes.stack) {
    if (!layer.route) continue
    for (const routeLayer of layer.route.stack) {
      if (typeof routeLayer.handle !== "function") missing.push(layer.route.path)
    }
  }
  assert.deepEqual(missing, [])
  const registeredHandlers = new Set(learningRoutes.stack
    .filter((layer) => layer.route)
    .flatMap((layer) => layer.route.stack.map((routeLayer) => routeLayer.handle)))
  for (const [name, handler] of Object.entries(learningController)) {
    assert.ok(registeredHandlers.has(handler), `${name} is connected to a protected route`)
  }
  for (const name of [
    "getOverview",
    "getCourses",
    "getCourse",
    "startQuiz",
    "submitQuiz",
    "getPendingQuizAttempts",
    "submitAssignment",
    "createLearningPath",
    "createSession",
    "getCertificates",
    "getTeamLearning",
    "getReports",
    "getLearningProfile"
  ]) {
    assert.equal(typeof learningController[name], "function", `${name} is exported`)
  }
})

test("public certificate verification route is registered independently", () => {
  const routes = learningPublicRoutes.stack
    .filter((layer) => layer.route)
    .map((layer) => layer.route.path)
  assert.deepEqual(routes, ["/certificates/:token"])
})
