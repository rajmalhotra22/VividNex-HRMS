// Generate the catalogue from registered routers and model definitions, without opening MongoDB.
const fs = require("node:fs")
const path = require("node:path")
const { createRequire } = require("node:module")
const root = path.join(__dirname, "..")
const backend = createRequire(path.join(root, "backend/server.js"))
const app = backend("./server")
const { protect } = backend("./middleware/authMiddleware")
const output = (file, body) => fs.writeFileSync(path.join(root, "docs", file), body + "\n")
const rows = []
const source = fs.readFileSync(path.join(root, "backend/server.js"), "utf8")
const mounts = Array.from(source.matchAll(/^app\.use\("\/api(\/[^"]+)",/gm), (m) => m[1])
const routers = app.router.stack.filter((l) => l.handle.stack)
if (mounts.length !== routers.length) throw Error("Review the API mount map")
const spec = {
  openapi: "3.0.3",
  info: {
    title: "VividNex HRMS",
    version: "1.0.0",
    description:
      "Route inventory. Request schemas cover selected operations. Additional role and ownership checks apply in handlers.",
  },
  servers: [{ url: "/api/v1" }],
  components: { securitySchemes: { session: { type: "apiKey", in: "cookie", name: "token" } } },
  paths: {},
}
const fields = {
  "POST /auth/login":
    "employeeId? password? federated? remember? challengeId? captcha? code? newPassword? confirmation?",
  "POST /integrations/holidays": "holiday date title destination confirm",
  "POST /integrations/signature": "envelope",
  "POST /integrations/locker/start": "confirm",
  "POST /integrations/locker/finish": "state code",
  "POST /auth/factor": "action password code?",
  "POST /auth/forgot": "email",
  "POST /auth/reset": "token password confirmation",
  "POST /account/activate": "token otp password confirmPassword",
  "POST /account/resend-otp": "token",
  "POST /recruitment/offers/{id}/convert": "confirm",
  "PUT /profile/change-password": "currentPassword newPassword confirmPassword",
  "POST /attendance/check-in": "workMode?",
  "POST /leaves/apply": "leaveType startDate endDate reason portion?",
  "POST /corrections": "date start end minutes reason",
  "POST /corrections/{id}": "decision status",
  "POST /documents":
    "files category title? visibility? employeeId? department? sharedWith? tags? folder? description? expiryDate?",
  "POST /documents/{id}/versions": "file",
  "PATCH /documents/{id}/hold": "held reference",
  "PATCH /documents/{id}/archive": "confirm",
  "PATCH /documents/{id}/verify": "status remarks?",
  "POST /recruitment/parse": "resume job? aliases?",
  "POST /helpdesk": "category priority description file?",
  "POST /helpdesk/{id}": "action note? agent? rating?",
  "POST /reports": "metric group from to departments? employees? name?",
  "POST /expenses": "kind category date paise purpose center file?",
  "PUT /expenses/{id}": "version kind category date paise purpose center",
  "POST /expenses/{id}/receipts": "version file",
  "POST /corrections/import": "employeeId eventId date start end minutes",
  "POST /rosters/rotation": "department start weeks sequence off? employees?",
  "POST /rosters/{id}/swap": "action employeeId?",
  "POST /assets/{id}/evidence": "kind file",
  "POST /engagement/{id}/review": "decision?",
  "POST /policies/deductions": "month department jurisdiction reference",
  "POST /policies/rules": "year type monthly carryCap cashCap",
  "POST /policies/credits": "employeeId year type action days reference",
  "POST /policies/type": "year type limit",
  "POST /policies/batch": "employeeIds month template version",
  "POST /expenses/{id}": "action note? reference? month?",
  "POST /rosters": "employeeId date shift",
  "POST /rosters/templates": "name kind start end grace breakMinutes overtime",
  "POST /engagement": "kind body date? employeeId?",
  "POST /engagement/{id}/respond": "score? action?",
  "POST /assets":
    "assetId assetName category serialNumber? brand? model? location? vendor? warranty? purchaseDate?",
  "POST /assets/{id}": "action employeeId? note?",
  "POST /organization": "employeeId manager?",
  "POST /policies/{id}/approve": "version",
  "POST /assistant": "question",
  "POST /workflows/{id}": "action",
  "POST /privacy": "kind details",
  "PUT /notifications/preferences": "muted browser? emailPreview? emailDelivery?",
  "PATCH /notifications/{id}": "archive? restore?",
}
function requestFields(list, url) {
  const properties = {},
    required = []
  let format = "application/json"
  for (const value of list.split(" ")) {
    const key = value.replace("?", "")
    if (key === value) required.push(key)
    let prop = { type: "string" }
    if (
      [
        "confirm",
        "remember",
        "browser",
        "emailPreview",
        "emailDelivery",
        "federated",
        "held",
        "restore",
        "archive",
      ].includes(key)
    )
      prop.type = "boolean"
    if (
      ["employeeIds", "employees", "departments", "muted", "sharedWith"].includes(key) &&
      url !== "/rosters/rotation"
    )
      prop = { type: "array", items: { type: "string" } }
    if (["file", "files", "resume"].includes(key)) {
      format = "multipart/form-data"
      prop = { type: "string", format: "binary" }
      if (key === "files") prop = { type: "array", items: prop, maxItems: 10 }
    }
    if (key === "otp") prop.pattern = "^[0-9]{6}$"
    if (key === "portion") prop.enum = ["Full", "Morning", "Afternoon"]
    if (key === "date" || key === "startDate" || key === "endDate") prop.format = "date"
    if (key === "paise" || key === "weeks" || key === "minutes")
      prop = { oneOf: [{ type: "integer" }, { type: "string", pattern: "^[0-9]+$" }] }
    if (key === "version" && url.startsWith("/expenses"))
      prop = { oneOf: [{ type: "integer" }, { type: "string" }] }
    properties[key] = prop
  }
  const row = { type: "object", properties, ...(required.length ? { required } : {}) }
  const schema =
    url === "/corrections/import"
      ? { type: "array", minItems: 1, maxItems: 100, items: { ...row, additionalProperties: false } }
      : row
  return {
    required: !!required.length,
    content: {
      [format]: { schema },
    },
  }
}
let count = 0
for (const [i, layer] of routers.entries()) {
  let shared = []
  for (const entry of layer.handle.stack) {
    if (!entry.route) {
      shared.push(entry.handle)
      continue
    }
    const chain = [...shared, ...entry.route.stack.map((s) => s.handle)]
    const roles = chain.find((f) => f.allowedRoles)?.allowedRoles
    const guarded = chain.includes(protect)
    const scope = roles?.join(", ") || (guarded ? "Session" : "Public")
    const url = (mounts[i] + entry.route.path).replace(/\/$/, "").replace(/:(\w+)/g, "{$1}")
    for (const method of Object.keys(entry.route.methods)) {
      const key = method.toUpperCase() + " " + url
      const body = fields[key]
      const parameters = Array.from(url.matchAll(/\{(\w+)\}/g), (m) => ({
        name: m[1],
        in: "path",
        required: true,
        schema: { type: "string" },
      }))
      const query = {
        "/calendar": ["start", "end"],
        "/rosters": ["from"],
        "/helpdesk": ["page", "priority", "status", "q"],
        "/policies/deductions": ["month"],
        "/policies/journal": ["month"],
        "/expenses": ["page", "q"],
        "/assets": ["page", "q"],
        "/engagement": ["page", "q"],
        "/assets/export.csv": ["q"],
        "/expenses/export.csv": ["q"],
        "/workflows": ["page", "status"],
        "/trends": ["metric", "benchmark", "department"],
        "/privacy": ["page", "module", "requestPage"],
        "/notifications": ["page", "archived", "category"],
        "/documents": ["page", "limit", "view", "search", "category", "status", "folder"],
      }[url]
      if (method === "get" && query)
        for (const name of query)
          parameters.push({
            name,
            in: "query",
            required: ["from", "start", "end", "month"].includes(name),
            schema: { type: "string" },
          })
      spec.paths[url] ??= {}
      if (spec.paths[url][method]) throw Error("Repeated operation " + key)
      spec.paths[url][method] = {
        summary: key,
        tags: [mounts[i].slice(1)],
        security: guarded ? [{ session: [] }] : [],
        description: "Router access — " + scope + ". Check record-level rules in the handler.",
        parameters,
        ...(body ? { requestBody: requestFields(body, url) } : {}),
        responses: {
          "2XX": { description: "Success. See module response contract or attachment headers." },
          400: { description: "Input or business rule failed" },
          ...(guarded
            ? {
                401: { description: "Session expired or invalid" },
                403: { description: "Outside permitted scope" },
              }
            : {}),
          404: { description: "Resource unavailable" },
          409: { description: "State conflict" },
          500: { description: "Server error" },
        },
      }
      rows.push("| `" + key + "` | " + scope + " | " + (body || "See handler") + " |")
      count++
    }
  }
}
output("openapi.json", JSON.stringify(spec, null, 2))
output(
  "ENDPOINTS.md",
  `# API operations

${count} registered method and path combinations. Prefix each path with \`/api\` or \`/api/v1\`. The role column describes the router guard only. Session means a valid cookie is required. Controllers can further restrict managers, owners, participants and workflow states. A question mark marks an optional input. See [API guide](API.md) for examples and response conventions.

| Operation | Router access | Selected body keys |
|---|---|---|
${rows.join("\n")}`,
)
const models = Object.values(backend("mongoose").models).sort((a, b) =>
  a.modelName.localeCompare(b.modelName),
)
const db = [],
  relations = new Set()
function list(model, schema, prefix = "") {
  schema.eachPath((name, field) => {
    const key = prefix + name
    const ref = field.options?.ref || field.embeddedSchemaType?.options?.ref
    const info = [
      field.isRequired ? "required" : "",
      field.options.select === false ? "hidden by default" : "",
      ref ? "ref " + ref : "",
    ].filter(Boolean)
    db.push("| `" + key + "` | " + field.instance + " | " + info.join(", ") + " |")
    if (ref && ref !== model) relations.add("  " + model + " }o--o{ " + ref + " : refers_to")
    if (field.schema && prefix.length < 120)
      list(model, field.schema, key + (field.instance === "Array" ? "[]." : "."))
  })
}
for (const m of models) {
  db.push(
    "## " + m.modelName + " · `" + m.collection.name + "`",
    "",
    "| Field | Type | Schema notes |",
    "|---|---|---|",
  )
  list(m.modelName, m.schema)
  db.push(
    "",
    "Indexes declared by the schema, in addition to MongoDB’s default ID index",
    "",
    "```json",
    JSON.stringify(m.schema.indexes(), null, 2),
    "```",
    "",
  )
}
output(
  "DATABASE.md",
  [
    "# Collection reference",
    "",
    "Loaded " +
      models.length +
      " Mongoose models. This catalogue describes source definitions, not actual Atlas records or deployed indexes. Hidden fields must also be excluded when building responses from newly created documents. See [architecture](ARCHITECTURE.md) for the core ER diagram.",
    "",
    ...db,
    "## Reference graph",
    "",
    "Each edge indicates the presence of a reference. Multiplicity is schematic. See the field table for arrays and required values.",
    "",
    "```mermaid",
    "erDiagram",
    ...relations,
    "```",
  ].join("\n"),
)
console.log({ operations: count, models: models.length, relationships: relations.size })
