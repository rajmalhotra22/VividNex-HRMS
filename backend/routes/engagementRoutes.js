const { createHmac } = require("node:crypto")
const { Post, surveys, kinds, Visibility, summary } = require("../models/Engagement")
const User = require("../models/User")
const {
  router,
  hr,
  staff,
  text,
  person,
  day,
  number,
  requireValue,
  today,
  same,
} = require("../services/workspace")
const { publish } = require("../services/notifications")
const api = router()
const voter = (post, user) =>
  createHmac("sha256", process.env.SURVEY_SECRET || process.env.JWT_SECRET)
    .update(post + "/" + user)
    .digest("hex")
api.get("/", async (req, res) => {
  const employee = req.user._id
  const filter = require("../services/listExport").search(
    {
      declined: { $ne: true },
      ...(staff(req.user) ? {} : { approved: true }),
    },
    req.query.q,
    ["body", "kind", "recipient"],
  )
  const page = number(req.query.page ?? 1, 1, 100000)
  const [rows, total] = await Promise.all([
    Post.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * 25)
      .limit(25),
    Post.countDocuments(filter),
  ])
  const visible = await Visibility.exists({ employee, visible: true })
  const date = today()
  const celebrations = (await require("../services/milestones").milestones(date, date)).map(
    (event) => event.title,
  )
  res.json({
    total,
    visible: Boolean(visible),
    celebrations,
    kinds: staff(req.user) ? kinds : ["Kudos", "Suggestion", "Reward"],
    surveys,
    items: rows.map((p) => ({
      _id: p._id,
      kind: p.kind,
      body: p.body,
      date: p.date,
      author: p.author,
      recipient: p.recipient,
      approved: p.approved,
      canReview: staff(req.user) && !same(p.nominatedBy, employee) && !same(p.nominee, employee),
      closed: p.closed,
      past: p.kind === "Event" && p.date < date,
      registered: p.registered.some((id) => same(id, employee)),
      count: p.registered.length,
      voted: p.voters.includes(voter(p._id, employee)),
      summary: summary(p),
    })),
  })
})
api.post("/visibility", async (req, res) => {
  await Visibility.updateOne(
    { employee: req.user._id },
    { visible: req.body.visible === true },
    { upsert: true },
  )
  res.sendStatus(204)
})
async function announce(post) {
  if (post.kind !== "Announcement") return
  for await (const u of User.find({ isActive: true }).select("_id").lean())
    await publish(u._id, "Announcement", post._id, "New company announcement")
}
api.post("/", async (req, res) => {
  const { kind, body } = req.body
  requireValue(staff(req.user) || ["Kudos", "Suggestion", "Reward"].includes(kind), "Access denied", 403)
  if (kind === "Event")
    requireValue(day(req.body.date) >= today(), "Choose today or a future event date")
  const nominee = kind === "Reward" ? await person(req.body.employeeId) : null
  requireValue(!nominee || !same(nominee._id, req.user._id), "Choose a colleague for recognition")
  const recipient = ["Kudos", "Welcome", "Badge", "Employee of the month"].includes(kind)
    ? (await person(req.body.employeeId)).name
    : undefined
  const post = await Post.create({
    kind,
    recipient: nominee?.name || recipient,
    nominee: nominee?._id,
    nominatedBy: nominee ? req.user._id : undefined,
    body: text(body, 2000),
    author: kind === "Suggestion" ? "Anonymous" : req.user.name,
    date: kind === "Event" ? day(req.body.date) : today(),
    approved: !nominee && kind !== "Suggestion" && (staff(req.user) || kind === "Kudos"),
  })
  if (post.approved) await announce(post)
  res.sendStatus(201)
})
api.post("/:id/review", hr, async (req, res) => {
  const post = await Post.findById(req.params.id)
  requireValue(post && !post.declined && !post.closed, "Review unavailable", 409)
  if (!post.approved) {
    requireValue(
      !same(post.nominatedBy, req.user._id) && !same(post.nominee, req.user._id),
      "Independent review required",
      403,
    )
    requireValue(["Suggestion", "Reward"].includes(post.kind), "Review unavailable", 409)
    post.declined = req.body?.decision === "Decline"
    if (post.kind === "Reward" && !post.declined) {
      requireValue(req.body?.decision === "Approve", "Confirm recognition")
      requireValue(
        await User.exists({
          _id: post.nominee,
          isActive: true,
          isDeleted: { $ne: true },
          accountActivated: true,
        }),
        "Employee unavailable",
        409,
      )
    }
    post.approved = !post.declined
  } else {
    requireValue(surveys.includes(post.kind), "Already reviewed", 409)
    post.closed = true
  }
  post.reviewedBy = req.user._id
  await post.save()
  if (post.nominee && post.approved)
    await publish(
      post.nominee,
      "Announcement",
      "reward/" + post._id,
      "Your recognition has been published in Community.",
    )
  res.sendStatus(204)
})
api.post("/:id/respond", async (req, res) => {
  const employee = req.user._id
  const post = await Post.findOne({ _id: req.params.id, approved: true })
  requireValue(post)
  if (post.kind === "Event") {
    requireValue(post.date >= today(), "Event has ended", 409)
    const remove = req.body.action === "Withdraw"
    requireValue(remove || req.body.action === undefined || req.body.action === "Join")
    const result = await Post.updateOne(
      {
        _id: post._id,
        approved: true,
        date: { $gte: today() },
        registered: remove ? employee : { $ne: employee },
      },
      remove ? { $pull: { registered: employee } } : { $addToSet: { registered: employee } },
    )
    requireValue(result.modifiedCount, "Registration changed. Refresh and retry.", 409)
  } else {
    requireValue(surveys.includes(post.kind))
    const score = number(req.body.score, 0, 10)
    const token = voter(post._id, employee)
    const result = await Post.updateOne(
      { _id: post._id, closed: { $ne: true }, voters: { $ne: token } },
      { $push: { voters: token }, $inc: { total: score, net: score >= 9 ? 1 : score <= 6 ? -1 : 0 } },
    )
    requireValue(result.modifiedCount, "Already responded or closed", 409)
  }
  res.sendStatus(204)
})
module.exports = api
