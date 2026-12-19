const { randomBytes, createHash } = require("node:crypto")
const bcrypt = require("bcryptjs")
const mail = require("./mailPreview")
const User = require("../models/User")
const active = { isActive: true, isDeleted: { $ne: true }, accountActivated: true }
const digest = (token) => createHash("sha256").update(token).digest("hex")
async function request(email) {
  if (typeof email !== "string" || email.length > 254) return
  const token = randomBytes(32).toString("hex")
  const result = await User.updateOne(
    { ...active, email: email.trim().toLowerCase() },
    {
      $set: {
        resetPasswordToken: digest(token),
        resetPasswordExpires: new Date(Date.now() + 15 * 60000),
      },
    },
  )
  if (result.matchedCount)
    await mail
      .deliver(
        "Reset",
        "Use this link within 15 minutes to choose a new password.",
        (process.env.CLIENT_URL || "http://localhost:5173") + "/forgot-password#" + token,
        { ...active, resetPasswordToken: digest(token), resetPasswordExpires: { $gt: new Date() } },
      )
      .catch(() => console.error("Reset email unavailable"))
}
async function redeem({ token, password, confirmation }) {
  if (
    typeof token !== "string" ||
    !/^([a-f0-9]{64})$/.test(token) ||
    typeof password !== "string" ||
    password.length < 12 ||
    Buffer.byteLength(password) > 72 ||
    password !== confirmation
  )
    return false
  const hash = await bcrypt.hash(password, 12)
  const result = await User.updateOne(
    { ...active, resetPasswordToken: digest(token), resetPasswordExpires: { $gt: new Date() } },
    {
      $set: { password: hash, sessionId: null, passwordChangedAt: new Date() },
      $unset: { resetPasswordExpires: 1, resetPasswordToken: 1, mfaPending: 1, mfaUntil: 1 },
    },
  )
  return result.modifiedCount === 1
}
module.exports = { request, redeem }
