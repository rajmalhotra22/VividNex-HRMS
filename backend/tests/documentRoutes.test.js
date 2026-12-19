const test = require("node:test")
const assert = require("node:assert/strict")
const router = require("../routes/documentRoutes")

function routeMap() {
  return router.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods).filter((method) => layer.route.methods[method])
    }))
}

test("document management routes expose library, private content, sharing and required-document workflows", () => {
  const routes = routeMap()
  const registered = new Set(routes.flatMap((route) => route.methods.map((method) => `${method.toUpperCase()} ${route.path}`)))
  for (const required of [
    "GET /",
    "POST /",
    "GET /:id/preview",
    "GET /:id/download",
    "POST /:id/versions",
    "PATCH /:id/verify",
    "PATCH /:id/hold",
    "GET /:id/history",
    "PATCH /:id/archive",
    "GET /requirements/me",
    "GET /requirements/compliance",
    "PUT /requirements/:category",
    "GET /retention",
    "PUT /retention/:category"
  ]) {
    assert.ok(registered.has(required), `Missing document route: ${required}`)
  }
})
