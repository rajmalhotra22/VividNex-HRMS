const { router, define, text, ref } = require("../services/workspace")
const { classify, answer } = require("../services/assistant")
const api = router()
const Chat = define("Conversation", {
  employee: { ...ref, unique: true },
  messages: [{ question: String, reply: String, mode: String, intent: String }],
})
api.get("/", async (req, res) => {
  const conversation = await Chat.findOne({ employee: req.user._id }).lean()
  const messages = conversation?.messages || []
  // Policy access can change after an assignment, role change or withdrawal.
  const cache = new Map()
  for (const message of messages) {
    if (message.intent !== "policy") continue
    if (!cache.has(message.question))
      cache.set(message.question, await answer(req.user, message.question, "policy"))
    message.reply = cache.get(message.question) || "No currently available policy matches."
  }
  res.json({ messages })
})
api.delete("/", async (req, res) => {
  await Chat.deleteOne({ employee: req.user._id })
  res.sendStatus(204)
})
api.post(
  "/",
  require("express-rate-limit").rateLimit({ limit: 30, windowMs: 60000 }),
  async (req, res) => {
    const question = text(req.body.question, 500)
    const result = await classify(question)
    const reply =
      result.intent === "policy"
        ? ""
        : (await answer(req.user, question, result.intent)) || "No matching records in your workspace."
    await Chat.updateOne(
      { employee: req.user._id },
      { $push: { messages: { $each: [{ question, reply, ...result }], $slice: -20 } } },
      { upsert: true },
    )
    res.sendStatus(201)
  },
)
module.exports = api
