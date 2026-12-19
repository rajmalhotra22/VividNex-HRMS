const router = require("express").Router()
const { protect } = require("../middleware/authMiddleware")
const { Notice, Preferences, categories } = require("../models/Notification")
const { changes } = require("../services/notifications")
router.use(protect)
router.get("/stream", (req, res) => {
  const id = String(req.user._id)
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-store",
    "X-Accel-Buffering": "no",
  })
  // Only invalidations travel over SSE. Reading data always rechecks the session.
  const refresh = () => res.write("data: refresh\n\n")
  changes.on(id, refresh)
  refresh()
  const pulse = setInterval(() => res.write(": heartbeat\n\n"), 15000)
  const expiry = setTimeout(() => res.end(), 120000)
  res.on("close", () => {
    clearInterval(pulse)
    clearTimeout(expiry)
    changes.off(id, refresh)
  })
})
router.get("/", async (req, res) => {
  const recipient = req.user._id
  const filter = { recipient, archived: req.query.archived === "true" }
  const page = Math.max(1, parseInt(req.query.page) || 1)
  if (categories.includes(req.query.category)) filter.category = req.query.category
  const [items, unread, prefs, total] = await Promise.all([
    Notice.find(filter)
      .select("message category createdAt readAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * 20)
      .limit(20)
      .lean(),
    Notice.countDocuments({ recipient, archived: false, readAt: null }),
    Preferences.findOne({ recipient }).select("muted browser emailPreview emailDelivery").lean(),
    Notice.countDocuments(filter),
  ])
  res.json({
    smtp: require("../services/emailService").enabled(),
    items,
    unread,
    prefs: prefs || { muted: [] },
    categories,
    total,
  })
})
router.put("/preferences", async (req, res) => {
  const { muted, browser, emailPreview } = req.body
  if (!Array.isArray(muted) || !muted.every((c) => categories.includes(c))) return res.sendStatus(400)
  await Preferences.updateOne(
    { recipient: req.user._id },
    {
      muted,
      browser: browser === true,
      emailPreview: emailPreview === true,
      emailDelivery: req.body.emailDelivery === true && require("../services/emailService").enabled(),
    },
    { upsert: true },
  )
  res.sendStatus(204)
})
router.patch("/:id", async (req, res) => {
  const recipient = req.user._id
  if (req.params.id === "all")
    await Notice.updateMany({ recipient, archived: false, readAt: null }, { readAt: new Date() })
  else {
    if (!/^[a-f0-9]{24}$/i.test(req.params.id)) return res.sendStatus(400)
    const update =
      req.body?.restore === true
        ? { archived: false }
        : req.body?.archive === true
          ? { archived: true, readAt: new Date() }
          : { readAt: new Date() }
    if (!(await Notice.updateOne({ recipient, _id: req.params.id }, update)).matchedCount)
      return res.sendStatus(404)
  }
  changes.emit(String(recipient))
  res.sendStatus(204)
})
module.exports = router
