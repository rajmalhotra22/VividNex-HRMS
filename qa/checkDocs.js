const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const root = path.resolve(__dirname, "..")
const read = (name) => fs.readFileSync(path.resolve(root, name), "utf8")
const files = [
  "README.md",
  "FINAL_PROJECT_STATUS.md",
  "FINAL_DEPLOYMENT_REPORT.md",
  "TEST_REPORT.md",
  "PROJECT_PROGRESS.md",
  "DEVELOPMENT_ROADMAP.md",
  "NEXT_ACTIONS.md",
  ...fs
    .readdirSync(path.join(root, "docs"))
    .filter((f) => f.endsWith(".md"))
    .map((f) => "docs/" + f),
]
for (const file of files) {
  for (const [, link] of read(file).matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(?:https?:|#|mailto:)/.test(link)) continue
    assert.ok(
      fs.existsSync(path.resolve(root, path.dirname(file), link.split("#")[0])),
      file + " links to " + link,
    )
  }
}
for (const [file, n] of [
  ["INTERVIEW", 100],
  ["PRESENTATION", 20],
]) {
  const numbers = [...read("docs/" + file + ".md").matchAll(/^(\d+)\. \*\*/gm)].map((m) => +m[1])
  assert.deepEqual(
    numbers,
    Array.from({ length: n }, (_, i) => i + 1),
  )
}
const spec = JSON.parse(read("docs/openapi.json"))
let count = 0
for (const [url, methods] of Object.entries(spec.paths)) {
  for (const operation of Object.values(methods)) {
    const placeholders = Array.from(url.matchAll(/\{(\w+)\}/g), (m) => m[1])
    assert.deepEqual(
      operation.parameters.filter((p) => p.in === "path" && p.required).map((p) => p.name),
      placeholders,
    )
    assert.ok(operation.responses)
    count++
  }
}
assert.ok(read("docs/ENDPOINTS.md").includes(count + " registered method"))
console.log("PASS documentation links, training materials and", count, "operations")
