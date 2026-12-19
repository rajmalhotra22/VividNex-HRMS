const Expense = require("../models/Expense")
const Payroll = require("../models/Payroll")
const { publish } = require("../services/notifications")
const {
  router,
  staff,
  requireValue,
  same,
  store,
  fileEndpoint,
  publicRow,
  upload,
  text,
  day,
  number,
  hr,
  define,
} = require("../services/workspace")
const Limit = define("ExpenseLimit", { category: { type: String, unique: true }, paise: Number })
const api = router()
const { getDocumentStorageProvider } = require("../services/documentStorage")
const categories = ["Hotel", "Transport", "Food", "Mileage", "Other"]
const scope = async (user) =>
  staff(user)
    ? { $or: [{ employee: user._id }, { status: { $ne: "Draft" } }] }
    : user.role === "Manager" && user.department && user.department !== "Unassigned"
      ? {
          $or: [
            { employee: user._id },
            {
              department: user.department,
              employee: {
                $in: await require("../models/User").distinct("_id", {
                  department: user.department,
                  isDeleted: { $ne: true },
                }),
              },
              status: { $nin: ["Draft", "Cancelled"] },
            },
          ],
        }
      : { employee: user._id }
function actions(row, user) {
  if (same(row.employee, user._id))
    return row.status === "Draft" ? ["Submit", "Cancel"] : row.status === "Submitted" ? ["Cancel"] : []
  if (
    row.status === "Submitted" &&
    user.role === "Manager" &&
    row.department === user.department &&
    user.department !== "Unassigned"
  )
    return ["Manager Approval", "Reject"]
  if (!staff(user)) return []
  const finance = process.env.FINANCE_REVIEWERS?.split(",")
    .map((v) => v.trim())
    .includes(user.employeeId)
  if (row.status === "Manager Approval" && finance && !same(row.manager, user._id))
    return ["Finance Approval", "Reject"]
  if (row.status === "Finance Approval") return ["Approve", "Reject"]
  if (row.status === "Approved")
    return row.payroll ? ["Remove from payroll"] : ["Include in payroll", "Record reimbursement"]
  return []
}
const lists = require("../services/listExport")
async function matching(req) {
  return lists.search(await scope(req.user), req.query.q, [
    "employeeId",
    "category",
    "kind",
    "status",
    "center",
    "date",
  ])
}
api.get("/export.csv", async (req, res) => {
  const query = Expense.find(await matching(req))
    .select("employeeId date category paise status")
    .sort({ createdAt: -1, _id: -1 })
  await lists.csv(res, "claims", ["Employee", "Date", "Category", "Paise", "Status"], query, (row) => [
    row.employeeId,
    row.date,
    row.category,
    row.paise,
    row.status,
  ])
})
api.get("/", async (req, res) => {
  const filter = await matching(req)
  const page = number(req.query.page ?? 1, 1, 100000)
  const [rows, summary, limits] = await Promise.all([
    Expense.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * 25)
      .limit(25),
    Expense.aggregate([
      { $match: filter },
      { $group: { _id: "$status", count: { $sum: 1 }, paise: { $sum: "$paise" } } },
    ]),
    Limit.find(),
  ])
  res.json({
    categories,
    limits,
    total: summary.reduce((n, r) => n + r.count, 0),
    amounts: Object.fromEntries(summary.map((r) => [r._id, r.paise])),
    items: rows.map((r) => ({
      ...publicRow(r),
      receipts: r.receipts.map((f) => ({ _id: f._id, name: f.originalName })),
      actions: actions(r, req.user),
    })),
  })
})
api.post("/limits", hr, async (req, res) => {
  requireValue(categories.includes(req.body.category))
  await Limit.updateOne(
    { category: req.body.category },
    { paise: number(req.body.paise, 1) },
    { upsert: true },
  )
  res.sendStatus(204)
})
async function draft(row, body) {
  const { category, kind } = body
  requireValue(categories.includes(category) && ["Expense", "Travel", "Advance"].includes(kind))
  const paise = number(body.paise, 1, 1e12)
  const date = day(body.date)
  const fingerprint = [row.employee, category, date, paise].join("/")
  Object.assign(row, {
    category,
    kind,
    paise,
    date,
    fingerprint,
    purpose: text(body.purpose),
    center: text(body.center, 80),
    duplicate: Boolean(
      await Expense.exists({
        _id: { $ne: row._id },
        fingerprint,
        status: { $nin: ["Rejected", "Cancelled"] },
      }),
    ),
  })
}
api.post("/", upload, async (req, res) => {
  const row = new Expense({
    employee: req.user._id,
    employeeId: req.user.employeeId,
    department: req.user.department,
  })
  await draft(row, req.body)
  await store(row, req.file)
  res.sendStatus(201)
})
async function ownDraft(req) {
  const row = await Expense.findOne({
    _id: req.params.id,
    employee: req.user._id,
    status: "Draft",
    __v: number(req.body.version),
  })
  requireValue(row, "Draft unavailable or changed", 409)
  return row
}
api.put("/:id", async (req, res) => {
  const row = await ownDraft(req)
  await draft(row, req.body)
  row.history.push({ action: "Edited draft", author: req.user.name })
  await row.save()
  res.sendStatus(204)
})
api.post("/:id/receipts", upload, async (req, res) => {
  const row = await ownDraft(req)
  requireValue(
    row.receipts.length < 9 && req.file,
    "Choose a file. Up to nine additional receipts are allowed.",
  )
  const provider = getDocumentStorageProvider()
  const file = await provider.save(req.file)
  try {
    row.receipts.push(file)
    await row.save()
  } catch (error) {
    await provider.remove(file.key)
    throw error
  }
  res.sendStatus(201)
})
api.get("/:id/receipts/:receipt", async (req, res) => {
  const row = await Expense.findOne({ ...(await scope(req.user)), _id: req.params.id })
  const file = row?.receipts.id(req.params.receipt)
  requireValue(file, "Receipt unavailable", 404)
  res.download(getDocumentStorageProvider().resolve(file.key), file.originalName)
})
fileEndpoint(api, Expense, scope)
api.post("/:id", async (req, res) => {
  const row = await Expense.findOne({ ...(await scope(req.user)), _id: req.params.id })
  const { action } = req.body
  requireValue(row && actions(row, req.user).includes(action), "Action unavailable", 403)
  if (["Remove from payroll", "Include in payroll"].includes(action)) {
    await require("../services/reimbursements").reserve(
      row,
      req.user,
      req.body.month,
      action === "Remove from payroll",
    )
    return res.sendStatus(204)
  }
  const note = text(
    req.body.note || "",
    500,
    action === "Reject" || (row.duplicate && action.endsWith("Approval")) ? 1 : 0,
  )
  if (action === "Submit") {
    const limit = await Limit.findOne({ category: row.category })
    requireValue(!limit || row.paise <= limit.paise, "Amount exceeds category limit")
    row.duplicate = !!(await Expense.exists({
      _id: { $ne: row._id },
      fingerprint: row.fingerprint,
      status: { $nin: ["Cancelled", "Rejected"] },
    }))
  }
  if (action === "Manager Approval") row.manager = req.user._id
  if (action === "Record reimbursement") {
    row.reservation = row.fingerprint
    row.reference = text(req.body.reference, 100).toUpperCase()
    if (req.body.month) {
      const payroll = await Payroll.findOne({
        employee: row.employee,
        month: text(req.body.month, 7),
        status: "Paid",
        reviewRequired: { $ne: true },
      })
      requireValue(
        payroll,
        "Only legacy paid payroll can be linked after payment. Include new claims before review.",
      )
      row.payroll = payroll._id
    }
  }
  row.status =
    {
      Submit: "Submitted",
      Cancel: "Cancelled",
      Reject: "Rejected",
      Approve: "Approved",
      "Record reimbursement": "Reimbursed",
    }[action] || action
  row.history.push({ action, note, author: req.user.name })
  await row.save()
  await publish(row.employee, "Expense", row._id + "/" + row.__v, "Claim status · " + row.status)
  res.sendStatus(204)
})
module.exports = api
module.exports.actions = actions
