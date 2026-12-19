const test = require("node:test")
const assert = require("node:assert/strict")
const controllers = [
  require("../controllers/onboardingController"),
  require("../controllers/onboardingPeopleController"),
  require("../controllers/onboardingConfigController")
]
const routes = require("../routes/onboardingRoutes")

test("every onboarding controller export is registered on a protected route", () => {
  const handlers = new Set(routes.stack
    .filter((layer) => layer.route)
    .flatMap((layer) => layer.route.stack.map((item) => item.handle)))
  for (const controller of controllers) {
    for (const [name, handler] of Object.entries(controller)) {
      assert.equal(typeof handler, "function", `${name} is a handler`)
      assert.ok(handlers.has(handler), `${name} is attached to an onboarding route`)
    }
  }
})

test("onboarding API exposes employee, HR, document, policy, training, asset and probation workflows", () => {
  const paths = routes.stack.filter((layer) => layer.route).map((layer) => layer.route.path)
  for (const path of [
    "/me",
    "/",
    "/templates",
    "/:id/profile",
    "/:id/submit",
    "/:id/documents",
    "/documents/:documentId/versions/:version/download",
    "/:id/bank-details",
    "/policies/:policyId/acknowledge",
    "/assets/:assetId/acknowledge",
    "/meetings",
    "/probation/:id/decision",
    "/:id/letters"
  ]) assert.ok(paths.includes(path), `${path} is registered`)
})
