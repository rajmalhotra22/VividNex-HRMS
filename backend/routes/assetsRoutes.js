const Asset = require("../models/AssetAllocation")
const { router, staff, hr, requireValue, person, text, day, same } = require("../services/workspace")
const { define, ref, store, attachment, upload } = require("../services/workspace")
const { getDocumentStorageProvider } = require("../services/documentStorage")
const Evidence = define("InventoryEvidence", {
  asset: {
    type: require("mongoose").Schema.Types.ObjectId,
    ref: "AssetAllocation",
    required: true,
    index: true,
  },
  author: ref,
  kind: { type: String, enum: ["Photo", "Invoice", "Maintenance"] },
  file: attachment,
})
const api = router()
api.post("/:id/evidence", hr, upload, async (req, res) => {
  const kind = text(req.body.kind, 30)
  requireValue(["Photo", "Invoice", "Maintenance"].includes(kind) && req.file, "Choose an evidence file")
  requireValue(
    ["image/jpeg", "image/png", "image/webp"].includes(req.file.mimetype) ||
      (kind !== "Photo" && req.file.mimetype === "application/pdf"),
    "Use an image, or a PDF for invoices and maintenance",
  )
  requireValue(await Asset.exists({ _id: req.params.id }), "Asset unavailable", 404)
  await store(new Evidence({ asset: req.params.id, author: req.user._id, kind }), req.file)
  res.sendStatus(201)
})
api.get("/:id/evidence/:file", hr, async (req, res) => {
  const row = await Evidence.findOne({ _id: req.params.file, asset: req.params.id })
  requireValue(row, "File unavailable", 404)
  const location = getDocumentStorageProvider().resolve(row.file.key)
  if (row.kind === "Photo" && req.query.preview === "1") {
    res.set("X-Content-Type-Options", "nosniff")
    return res.type(row.file.mimeType).sendFile(location)
  }
  return res.download(location, row.file.originalName)
})
const free = ["Available", "Returned"]
function actions(row, user) {
  if (row.status === "Retired") return []
  if (!staff(user)) {
    if (free.includes(row.status)) return ["Request"]
    return same(row.employee, user._id) && row.status === "Allocated" ? ["Acknowledge"] : []
  }
  if (row.onboarding && !free.includes(row.status)) return []
  if (row.status === "Allocated" && same(row.employee, user._id))
    return ["Acknowledge", "Return", "Transfer"]
  if (row.status === "Requested") return same(row.employee, user._id) ? [] : ["Approve", "Decline"]
  if (row.status === "Approved") return ["Allocate", "Decline"]
  if (["Acknowledged", "Allocated"].includes(row.status)) return ["Return", "Transfer"]
  return free.includes(row.status)
    ? ["Assign", "Maintenance", "Damaged", "Lost", "Retired"]
    : ["Available", "Retired"]
}
function details(body) {
  const fields = {}
  for (const key of ["vendor", "location", "brand", "model", "serialNumber"])
    fields[key] = text(body[key] || "", 100, 0)
  for (const key of ["purchaseDate", "warranty"]) fields[key] = body[key] ? day(body[key]) : null
  return fields
}
const lists = require("../services/listExport")
function state(status) {
  return free.includes(status)
    ? "Available"
    : ["Allocated", "Acknowledged"].includes(status)
      ? "Assigned"
      : status
}
function matching(req) {
  const scope = staff(req.user) ? {} : { $or: [{ employee: req.user._id }, { status: { $in: free } }] }
  const filter = lists.search(scope, req.query.q, ["assetId", "assetName", "status", "category"])
  if (req.query.q) {
    const extra = ["Allocated", "Acknowledged", ...free].filter((s) =>
      state(s).toLowerCase().includes(req.query.q.trim().toLowerCase()),
    )
    if (extra.length) filter.$and[1].$or.push({ status: { $in: extra } })
  }
  return filter
}
api.get("/export.csv", hr, async (req, res) => {
  const query = Asset.find(matching(req))
    .select("assetId assetName status inventoryDepartment warranty")
    .sort({ updatedAt: -1, _id: -1 })
  await lists.csv(res, "inventory", ["ID", "Name", "State", "Department", "Warranty"], query, (row) => [
    row.assetId,
    row.assetName,
    state(row.status),
    row.inventoryDepartment,
    row.warranty,
  ])
})
api.get("/", async (req, res) => {
  const filter = matching(req)
  const page = require("../services/workspace").number(req.query.page ?? 1, 1, 100000)
  const [rows, total, available] = await Promise.all([
    Asset.find(filter)
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * 25)
      .limit(25),
    Asset.countDocuments(filter),
    Asset.countDocuments({ $and: [filter, { status: { $in: free } }] }),
  ])
  const files = new Map()
  if (staff(req.user)) {
    const docs = await Evidence.find({ asset: { $in: rows.map((row) => row._id) } })
      .select("asset kind file.originalName")
      .lean()
    for (const doc of docs) {
      const key = String(doc.asset)
      if (!files.has(key)) files.set(key, [])
      files.get(key).push({ _id: doc._id, kind: doc.kind, name: doc.file.originalName })
    }
  }
  res.json({
    total,
    available,
    categories: Asset.schema.path("category").enumValues,
    items: rows.map((row) => {
      const { _id, assetId, assetName, category, status, condition } = row
      const data = staff(req.user)
        ? row.toObject()
        : { _id, assetId, assetName, category, status, condition }
      return {
        ...data,
        evidence: files.get(String(_id)),
        actions: actions(row, req.user),
        state: state(status),
      }
    }),
  })
})
api.post("/", hr, async (req, res) => {
  const { assetId, assetName, category } = req.body
  await Asset.create({
    ...details(req.body),
    assetId: text(assetId, 80),
    assetName: text(assetName, 120),
    category,
    status: "Available",
    active: false,
  })
  res.sendStatus(201)
})
api.post("/:id", async (req, res) => {
  const row = await Asset.findById(req.params.id)
  const { action } = req.body
  requireValue(
    row && (actions(row, req.user).includes(action) || (staff(req.user) && action === "Edit")),
    "Action unavailable",
    403,
  )
  if (["Transfer", "Return"].includes(action)) {
    requireValue(
      !(await require("../models/Offboarding").exists({ employee: row.employee, active: true })),
      "Use the active exit clearance to record this return",
      409,
    )
  }
  const previous = row.employee
  if (["Approve", "Allocate"].includes(action)) {
    const valid = await require("../models/User").exists({
      _id: row.employee,
      isActive: true,
      isDeleted: { $ne: true },
      accountActivated: true,
      department: row.inventoryDepartment,
    })
    requireValue(valid, "Employee eligibility changed. Decline and review the assignment.", 409)
  }
  if (action === "Retired" || action === "Maintenance" || action === "Lost" || action === "Damaged")
    row.active = false
  if (action === "Edit") Object.assign(row, details(req.body))
  else if (action === "Request" || action === "Assign" || action === "Transfer") {
    const employee = action === "Request" ? req.user : await person(req.body.employeeId)
    if (action === "Transfer") requireValue(!same(row.employee, employee._id), "Choose another employee")
    row.onboarding = null
    row.employee = employee._id
    row.inventoryDepartment = employee.department
    row.acknowledgedAt = null
    row.status = action === "Request" ? "Requested" : "Allocated"
    row.active = true
  } else if (action === "Acknowledge") {
    row.status = "Acknowledged"
    row.acknowledgedAt = new Date()
  } else if (action === "Return" || action === "Decline") {
    row.status = "Returned"
    row.active = false
  } else row.status = { Approve: "Approved", Allocate: "Allocated" }[action] || action
  if (["Allocate", "Assign", "Transfer"].includes(action)) {
    row.allocatedBy = req.user._id
    row.allocationDate = new Date()
  }
  if (action === "Transfer")
    row.history.push({ employee: previous, actor: req.user._id, status: "Transferred out" })
  row.history.push({
    employee: row.employee,
    actor: req.user._id,
    status: action,
    remarks: text(req.body.note || "", 300, 0),
  })
  if (["Return", "Decline"].includes(action)) {
    row.employee = null
    row.inventoryDepartment = ""
    row.acknowledgedAt = null
  }
  await row.save()
  res.sendStatus(204)
})
module.exports = api
module.exports.actions = actions
