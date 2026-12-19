const { router, define, staff, person, hr, requireValue, ref } = require("../services/workspace")
const User = require("../models/User")
const Department = require("../models/Department")
const api = router()
// A shared version ensures concurrent edits cannot both pass the cycle check on stale graphs.
const Chart = define("ReportingChart", {
  key: { type: String, unique: true },
  links: { type: Map, of: String, default: {} },
  history: [{ employee: ref, manager: ref, actor: ref, at: { type: Date, default: Date.now } }],
})
function valid(links, start) {
  const seen = new Set()
  for (let id = start; id; id = links.get(id)) {
    if (seen.has(id)) return false
    seen.add(id)
  }
  return true
}
api.get("/", async (req, res) => {
  const scope = staff(req.user)
    ? {}
    : req.user.department && req.user.department !== "Unassigned"
      ? { department: req.user.department }
      : { _id: req.user._id }
  const [users, chart, departments] = await Promise.all([
    User.find({ ...scope, isDeleted: { $ne: true }, isActive: true, accountActivated: true })
      .select("employeeId name designation department profilePhoto")
      .sort({ name: 1 })
      .lean(),
    Chart.findOne({ key: "company" }),
    Department.find().select("head name").lean(),
  ])
  const heads = new Map(departments.map((d) => [d.name, String(d.head)]))
  const ids = new Set(users.map((u) => String(u._id)))
  res.json({
    items: users.map((u) => {
      const parent = chart?.links.get(String(u._id))
      return {
        ...u,
        manager: ids.has(parent) ? parent : null,
        head: heads.get(u.department) === String(u._id),
      }
    }),
    history: staff(req.user) ? chart?.history.slice(-100) || [] : [],
  })
})
api.post("/", hr, async (req, res) => {
  const employee = await person(req.body.employeeId)
  const manager = req.body.manager
    ? await person(req.body.manager, { role: { $in: ["Manager", "HR", "Admin"] } })
    : null
  const chart = (await Chart.findOne({ key: "company" })) || new Chart({ key: "company" })
  const id = String(employee._id)
  if (manager) chart.links.set(id, String(manager._id))
  else chart.links.delete(id)
  requireValue(valid(chart.links, id), "Reporting lines cannot form a cycle")
  chart.history.push({ employee: employee._id, manager: manager?._id, actor: req.user._id })
  await chart.save()
  res.sendStatus(204)
})
module.exports = api
module.exports.valid = valid
