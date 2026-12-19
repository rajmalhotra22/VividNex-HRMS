const { define, ref } = require("../services/workspace")
const surveys = ["Poll", "Pulse", "Satisfaction", "eNPS"]
const kinds = [
  "Announcement",
  "Kudos",
  "Reward",
  "Event",
  "Employee of the month",
  "Welcome",
  "Badge",
  "Suggestion",
  ...surveys,
]
const Post = define("EngagementPost", {
  kind: { type: String, enum: kinds, required: true },
  body: String,
  author: String,
  recipient: String,
  nominee: ref,
  nominatedBy: ref,
  reviewedBy: ref,
  declined: Boolean,
  date: String,
  approved: Boolean,
  closed: { type: Boolean, default: false },
  registered: [ref],
  voters: [String],
  total: { type: Number, default: 0 },
  net: { type: Number, default: 0 },
})
const Visibility = define("CelebrationConsent", { employee: { ...ref, unique: true }, visible: Boolean })
function summary(post) {
  const n = post.voters.length
  if (!post.closed || n < 5) return null
  return {
    responses: n,
    mean: +(post.total / n).toFixed(2),
    eNPS: post.kind === "eNPS" ? Math.round((100 * post.net) / n) : undefined,
  }
}
module.exports = { surveys, kinds, Post, Visibility, summary }
