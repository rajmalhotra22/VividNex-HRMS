const router = require("express").Router()
const mongoose = require("mongoose")
const { protect, authorize } = require("../middleware/authMiddleware")
const { allowed, report } = require("../services/reporting")
const SavedReport = mongoose.model(
  "SavedReport",
  new mongoose.Schema({
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    name: { type: String, maxlength: 80 },
    options: Object,
  }),
)
router.use(protect, authorize("Admin", "HR", "Manager"))
router.get("/", async (req, res) =>
  res.json({
    metrics: allowed(req.user.role),
    saved: await SavedReport.find({ owner: req.user._id }).sort({ _id: -1 }).limit(100),
  }),
)
router.post("/", async (req, res) => {
  const { metric, group, from, to, departments, employees, name } = req.body
  const options = { metric, group, from, to, departments, employees }
  const result = await report(req.user, options)
  if (!result)
    return res.status(400).json({
      message:
        "Check dates and scope. Use Department for annual leave. Recruitment supports Month and Status without employee filters.",
    })
  if (typeof name === "string" && name.trim())
    await SavedReport.create({ owner: req.user._id, name: name.trim().slice(0, 80), options })
  res.json({ ...result, options })
})
router.delete("/:id", async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.sendStatus(400)
  const result = await SavedReport.deleteOne({ owner: req.user._id, _id: req.params.id })
  res.sendStatus(result.deletedCount ? 204 : 404)
})
module.exports = router
