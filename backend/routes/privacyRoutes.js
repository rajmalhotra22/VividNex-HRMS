const { router, hr, define, ref, requireValue, text, staff } = require("../services/workspace")
const { Activity, verify } = require("../middleware/activity")
const api = router()
const DataRequest = define("DataRequest", {
  employee: ref,
  employeeId: String,
  kind: String,
  details: String,
  decision: String,
  reviewer: ref,
  status: { type: String, default: "Requested" },
})
api.get("/", async (req, res) => {
  const filter = req.user.role === "Admin" ? {} : { actor: req.user._id }
  if (req.query.module) filter.module = text(req.query.module, 50)
  const page = Math.max(1, parseInt(req.query.page) || 1)
  const requestPage = require("../services/workspace").number(req.query.requestPage ?? 1, 1, 100000)
  const [requests, logs] = await Promise.all([
    DataRequest.find(staff(req.user) ? {} : { employee: req.user._id })
      .sort({ updatedAt: -1, _id: -1 })
      .skip((requestPage - 1) * 20)
      .limit(21),
    Activity.find(filter)
      .select("+signature")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * 40)
      .limit(41)
      .lean(),
  ])
  for (const log of logs) {
    log.integrity = verify(log)
    delete log.signature
  }
  res.json({
    requests: requests.slice(0, 20),
    moreRequests: requests.length > 20,
    logs: logs.slice(0, 40),
    moreLogs: logs.length > 40,
  })
})
api.post("/", async (req, res) => {
  const { kind, details } = req.body
  requireValue(["Access", "Correction", "Archive", "Withdraw consent"].includes(kind))
  await DataRequest.create({
    kind,
    details: text(details, 500),
    employee: req.user._id,
    employeeId: req.user.employeeId,
  })
  res.sendStatus(201)
})
api.post("/export", (req, res) => {
  requireValue(["SVG", "Excel XLSX", "CSV", "PDF"].includes(req.body?.type), "Unsupported export format")
  res.locals.exportFormat = req.body.type
  res.sendStatus(204)
})
api.post("/:id", hr, async (req, res) => {
  const result = await DataRequest.updateOne(
    { _id: req.params.id, employee: { $ne: req.user._id }, status: "Requested" },
    { decision: text(req.body.decision, 500), reviewer: req.user._id, status: "Reviewed" },
  )
  requireValue(result.modifiedCount, "Request unavailable", 409)
  res.sendStatus(204)
})
module.exports = api
