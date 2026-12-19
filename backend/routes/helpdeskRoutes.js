const { randomUUID } = require("node:crypto")
const { Ticket, Article, ServiceLevel } = require("../models/Ticket")
const {
  staff,
  hr,
  requireValue,
  text,
  number,
  router,
  person,
  store,
  fileEndpoint,
  publicRow,
  upload,
  same,
} = require("../services/workspace")
const { publish } = require("../services/notifications")
const api = router()
const scope = (user) => (staff(user) ? {} : { employee: user._id })
function actions(row, user) {
  const owner = same(row.employee, user._id)
  const agent = staff(user) && !owner
  if (row.status === "Closed") return owner && !row.rating ? ["Rate"] : []
  const list = ["Comment"]
  if (agent) list.push("Private note")
  if (row.status === "Resolved") return owner ? [...list, "Confirm", "Reopen"] : list
  if (agent) {
    list.push("Assign")
    if (row.agent) list.push("In Progress", "Waiting", "Resolve", "Escalate")
  }
  return list
}
function visible(row, user) {
  const data = publicRow(row)
  if (!staff(user) || same(row.employee, user._id))
    data.history = data.history.filter((h) => !h.internal)
  return {
    ...data,
    actions: actions(row, user),
    overdue: !!row.due && !row.resolved && row.due < Date.now(),
  }
}
api.get("/", async (req, res) => {
  const page = number(req.query.page ?? 1, 1, 100000)
  const limit = 25
  const filter = scope(req.user)
  if (req.query.status) filter.status = text(req.query.status, 30)
  if (req.query.priority) filter.priority = text(req.query.priority, 20)
  if (req.query.q) {
    const pattern = new RegExp(text(req.query.q, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
    filter.$or = ["code", "category", "priority", "status", "description", "agentCode"].map((field) => ({
      [field]: pattern,
    }))
  }
  const [rows, summary, articles, levels] = await Promise.all([
    Ticket.find(filter)
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Ticket.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          overdue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: [{ $type: "$due" }, "date"] },
                    { $lt: ["$due", new Date()] },
                    { $eq: [{ $ifNull: ["$resolved", null] }, null] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          elapsed: { $avg: { $subtract: ["$resolved", "$createdAt"] } },
        },
      },
    ]),
    Article.find({ archivedAt: null }).sort({ createdAt: -1 }),
    ServiceLevel.find(),
  ])
  const { total = 0, overdue = 0, elapsed } = summary[0] || {}
  res.json({
    items: rows.map((row) => visible(row, req.user)),
    articles,
    levels,
    page,
    total,
    overdue,
    pages: Math.ceil(total / limit),
    hours: elapsed == null ? null : (elapsed / 36e5).toFixed(1),
  })
})
api.post("/articles", hr, async (req, res) => {
  await Article.create({ title: text(req.body.title, 120), body: text(req.body.body, 4000) })
  res.sendStatus(201)
})
api.post("/articles/:id/archive", hr, async (req, res) => {
  requireValue(require("mongoose").isObjectIdOrHexString(req.params.id))
  const result = await Article.updateOne(
    { _id: req.params.id, archivedAt: null },
    { $set: { archivedAt: new Date(), archivedBy: req.user._id } },
  )
  requireValue(result.modifiedCount, "Article unavailable", 404)
  res.sendStatus(204)
})
api.post("/sla", hr, async (req, res) => {
  await ServiceLevel.updateOne(
    { priority: text(req.body.priority, 20) },
    { $set: { hours: number(req.body.hours, 1, 8760) } },
    { upsert: true, runValidators: true },
  )
  res.sendStatus(204)
})
api.post("/", upload, async (req, res) => {
  const { category, priority, description } = req.body
  const level = await ServiceLevel.findOne({ priority: text(priority, 20) })
  const row = new Ticket({
    employee: req.user._id,
    category,
    priority,
    description: text(description, 4000),
    code: "VN-" + randomUUID().slice(0, 12).toUpperCase(),
    due: level ? new Date(Date.now() + level.hours * 36e5) : undefined,
  })
  await store(row, req.file)
  await publish(row.employee, "Helpdesk", row.code, "Ticket " + row.code + " opened")
  res.sendStatus(201)
})
fileEndpoint(api, Ticket, scope)
api.post("/:id", async (req, res) => {
  const row = await Ticket.findOne({ ...scope(req.user), _id: req.params.id })
  const { action } = req.body
  requireValue(row && actions(row, req.user).includes(action), "Action unavailable", 403)
  const note = text(
    req.body.note || "",
    2000,
    ["Comment", "Private note", "Resolve", "Reopen", "Escalate"].includes(action) ? 1 : 0,
  )
  if (action === "Assign") {
    const agent = await person(req.body.agent, {
      role: { $in: ["Admin", "HR"] },
      _id: { $ne: row.employee },
    })
    row.agent = agent._id
    row.agentCode = agent.employeeId
    row.status = "Assigned"
  }
  if (action === "Rate") row.rating = number(req.body.rating, 1, 5)
  if (action === "Resolve") {
    row.resolved = new Date()
    row.status = "Resolved"
  }
  if (action === "Reopen") {
    row.resolved = null
    row.status = "Reopened"
  }
  if (action === "Confirm") row.status = "Closed"
  if (["Waiting", "In Progress"].includes(action)) row.status = action
  if (action === "Escalate") {
    row.priority = "Urgent"
    const level = await ServiceLevel.findOne({ priority: "Urgent" })
    if (level)
      row.due = new Date(Math.min(row.due?.getTime() ?? Infinity, Date.now() + level.hours * 3600000))
  }
  const internal = action === "Private note"
  row.history.push({
    action: action === "Assign" ? "Assigned to " + row.agentCode : action,
    note,
    author: req.user.name,
    internal,
  })
  await row.save()
  if (!internal)
    await publish(
      same(row.employee, req.user._id) ? row.agent : row.employee,
      "Helpdesk",
      row._id + "/" + row.__v,
      "Ticket " + row.code + " updated",
    )
  if (action === "Assign")
    await publish(row.agent, "Helpdesk", "assign/" + row._id + "/" + row.__v, "Ticket assigned to you")
  res.sendStatus(204)
})
module.exports = api
module.exports.rules = { actions, visible }
