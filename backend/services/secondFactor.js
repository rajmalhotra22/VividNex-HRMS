const crypto = require("node:crypto")
const { Secret, TOTP } = require("otpauth")
const User = require("../models/User")
const { requireValue } = require("./workspace")
function key() {
  const value = process.env.MFA_ENCRYPTION_KEY
  requireValue(
    typeof value === "string" && /^[a-f0-9]{64}$/i.test(value),
    "Authenticator configuration unavailable",
    503,
  )
  return Buffer.from(value, "hex")
}
function encrypt(id, secret) {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv)
  cipher.setAAD(Buffer.from(String(id)))
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64")
}
function verify(id, stored, token) {
  if (typeof token !== "string" || !/^\d{6}$/.test(token)) return null
  const bytes = Buffer.from(stored, "base64")
  const decipher = crypto.createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12))
  decipher.setAAD(Buffer.from(String(id)))
  decipher.setAuthTag(bytes.subarray(12, 28))
  const secret = Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString()
  const now = Date.now()
  const delta = new TOTP({
    secret: Secret.fromBase32(secret),
    period: 30,
    digits: 6,
    algorithm: "SHA1",
  }).validate({ token, timestamp: now, window: 1 })
  return delta === null ? null : Math.floor(now / 30000) + delta
}
const hash = (value) => crypto.createHash("sha256").update(value).digest("hex")
function loginGuard(user, code) {
  if (!user.mfaSecret) return { filter: { mfaSecret: null }, set: {} }
  if (typeof code === "string" && /^[a-fA-F0-9]{32}$/.test(code)) {
    const value = hash(code.toLowerCase())
    if (user.mfaRecovery?.includes(value))
      return { filter: { mfaSecret: user.mfaSecret, mfaRecovery: value }, set: {}, consume: value }
    return null
  }
  const counter = verify(user._id, user.mfaSecret, code)
  if (counter === null || counter <= user.mfaCounter) return null
  return {
    filter: { mfaSecret: user.mfaSecret, mfaCounter: { $lt: counter } },
    set: { mfaCounter: counter },
  }
}
async function status(req, res) {
  const user = await User.findById(req.user._id).select("+mfaSecret +mfaRecovery")
  res.json({
    available: Boolean(process.env.MFA_ENCRYPTION_KEY),
    enabled: Boolean(user.mfaSecret),
    recoveryCount: user.mfaRecovery?.length || 0,
  })
}
async function change(req, res) {
  const { password, action, code } = req.body
  const user = await User.findById(req.user._id).select(
    "+password +mfaPending +mfaUntil +mfaSecret +mfaCounter +mfaRecovery",
  )
  requireValue(
    typeof password === "string" &&
      Buffer.byteLength(password) <= 72 &&
      (await user.comparePassword(password)),
    "Check your password",
    403,
  )
  const filter = {
    _id: user._id,
    password: user.password,
    sessionId: req.sessionId,
    mfaSecret: user.mfaSecret || null,
  }
  if (action === "Start" && !user.mfaSecret) {
    const secret = new Secret({ size: 20 }).base32
    const result = await User.updateOne(filter, {
      mfaPending: encrypt(user._id, secret),
      mfaUntil: new Date(Date.now() + 600000),
    })
    requireValue(result.modifiedCount, "Refresh your session", 409)
    return res.json({ secret })
  }
  const clear = { mfaPending: 1, mfaUntil: 1 }
  let update, recovery
  if (action === "Enable" && !user.mfaSecret && user.mfaPending && user.mfaUntil > new Date()) {
    const counter = verify(user._id, user.mfaPending, code)
    requireValue(counter !== null, "Check the authenticator code", 403)
    filter.mfaPending = user.mfaPending
    filter.mfaUntil = { $gt: new Date() }
    recovery = Array.from({ length: 4 }, () => crypto.randomBytes(16).toString("hex"))
    update = {
      $set: { mfaSecret: user.mfaPending, mfaCounter: counter, mfaRecovery: recovery.map(hash) },
      $unset: clear,
    }
  } else if (action === "Disable" && user.mfaSecret) {
    const guard = loginGuard(user, code)
    requireValue(guard, "Use a fresh authenticator or unused recovery code", 403)
    Object.assign(filter, guard.filter)
    update = { $unset: { ...clear, mfaSecret: 1, mfaCounter: 1, mfaRecovery: 1 } }
  } else requireValue(false, "Refresh settings and start again", 409)
  const result = await User.updateOne(filter, update)
  requireValue(result.modifiedCount, "Refresh settings and use a new code", 409)
  res.json({ enabled: action === "Enable", recovery })
}
module.exports = { status, change, loginGuard, encrypt, verify }
