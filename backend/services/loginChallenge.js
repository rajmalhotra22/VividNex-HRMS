const { randomInt, randomUUID, createHmac, timingSafeEqual } = require("node:crypto")
const mongoose = require("mongoose")
const Challenge = mongoose.model(
  "LoginChallenge",
  new mongoose.Schema({
    _id: String,
    digest: Buffer,
    expires: { type: Date, expires: 0 },
  }),
)
const enabled = () => process.env.LOGIN_CAPTCHA === "true"
function digest(id, answer) {
  return createHmac("sha256", process.env.JWT_SECRET)
    .update(id + "/" + answer)
    .digest()
}
async function issue(req, res) {
  const sso = require("./sso")
  const federated = { providers: sso.list(), pending: Boolean(await sso.pending(req)) }
  res.set("Cache-Control","no-store")
  if (!enabled()) return res.json({ enabled: false, ...federated })
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  const answer = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("")
  const glyphs = Array.from(answer, (c, i) => {
    const x = 16 + i * 26,
      y = randomInt(31, 38)
    return `<text x="${x}" y="${y}" transform="rotate(${randomInt(-14, 15)} ${x} ${y})">${c}</text>`
  }).join("")
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="48"><g font-family="sans-serif" font-weight="bold" font-size="27" fill="#183d72">${glyphs}</g></svg>`
  const image = await require("sharp")(Buffer.from(svg)).png().toBuffer()
  const id = randomUUID()
  await Challenge.create({ _id: id, digest: digest(id, answer), expires: new Date(Date.now() + 180000) })
  res.json({ ...federated, enabled: true, id, image: "data:image/png;base64," + image.toString("base64") })
}
async function check(req, res, next) {
  if (!enabled()) return next()
  const { challengeId, captcha } = req.body || {}
  if (
    typeof challengeId === "string" &&
    challengeId.length === 36 &&
    typeof captcha === "string" &&
    captcha.length === 6
  ) {
    const row = await Challenge.findOneAndDelete({ _id: challengeId, expires: { $gt: new Date() } })
    if (row && timingSafeEqual(row.digest, digest(challengeId, captcha.toUpperCase()))) return next()
  }
  res.status(400).json({ message: "Incorrect or expired security code. Try the new code." })
}
module.exports = { issue, check, digest, Challenge }
