const crypto = require("node:crypto")
const mongoose = require("mongoose")
const Attempt = mongoose.model(
  "FederatedAttempt",
  new mongoose.Schema({
    _id: String,
    provider: String,
    state: String,
    nonce: String,
    verifier: String,
    employee: String,
    expires: { type: Date, expires: 0 },
  }),
)
const opaque = () => crypto.randomBytes(32).toString("hex")
const digest = (value) => crypto.createHash("sha256").update(value).digest("hex")
const cookie = "__Host-vn-sso"
const options = { httpOnly: true, secure: true, sameSite: "lax", path: "/" }
function providers(env = process.env) {
  if (env.SSO_ENABLED !== "true") return []
  const mapping = JSON.parse(env.SSO_SUBJECTS || "{}")
  const available = []
  for (const name of ["GOOGLE", "ENTRA"]) {
    if (!env[name + "_CLIENT_ID"] && !env[name + "_CLIENT_SECRET"]) continue
    const members = mapping[name]
    if (
      !env[name + "_CLIENT_ID"] ||
      !env[name + "_CLIENT_SECRET"] ||
      !members ||
      typeof members !== "object" ||
      Array.isArray(members) ||
      !Object.keys(members).length ||
      !Object.values(members).every((id) => typeof id === "string" && /^[a-f0-9]{24}$/.test(id))
    )
      throw Error("Invalid mapping")
    if (name === "ENTRA" && !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(env.ENTRA_TENANT_ID))
      throw Error("Invalid tenant")
    available.push({
      name,
      members,
      id: env[name + "_CLIENT_ID"],
      secret: env[name + "_CLIENT_SECRET"],
      issuer:
        name === "GOOGLE"
          ? "https://accounts.google.com"
          : "https://login.microsoftonline.com/" + env.ENTRA_TENANT_ID + "/v2.0",
    })
  }
  if (!available.length || !env.CLIENT_URL?.startsWith("https://"))
    throw Error("Incomplete SSO configuration")
  return available
}
function list() {
  return process.env.NODE_ENV === "production" ? providers().map((item) => item.name) : []
}
function identity(provider, claims) {
  if (
    claims?.iss !== provider.issuer ||
    typeof claims.sub !== "string" ||
    !Object.hasOwn(provider.members, claims.sub)
  )
    throw Error("Unmapped identity")
  return provider.members[claims.sub]
}
function key(req) {
  const value = req.cookies?.[cookie]
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value) ? digest(value) : null
}
async function pending(req) {
  if (!key(req) || !list().length) return null
  return Attempt.findOne({
    _id: key(req),
    employee: { $type: "string" },
    provider: { $in: list() },
    expires: { $gt: new Date() },
  }).lean()
}
async function consume(req, res, employee) {
  const grant = await Attempt.findOneAndDelete({
    _id: key(req),
    employee: String(employee),
    expires: { $gt: new Date() },
  })
  res.clearCookie(cookie, options)
  return Boolean(grant)
}
async function handle(req, res) {
  res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" })
  if (!list().includes(req.params.provider)) return res.sendStatus(404)
  const provider = providers().find((p) => p.name === req.params.provider)
  const callback = process.env.CLIENT_URL + "/api/auth/sso/" + provider.name + "/callback"
  try {
    const client = await import("openid-client")
    const config = await client.discovery(new URL(provider.issuer), provider.id, provider.secret)
    const token = opaque()
    const entry = { _id: digest(token), provider: provider.name, expires: new Date(Date.now() + 300000) }
    if (req.path.endsWith("/callback")) {
      const prior = await Attempt.findOneAndDelete({
        _id: key(req),
        provider: provider.name,
        state: { $type: "string" },
        expires: { $gt: new Date() },
      })
      if (!prior) throw Error("Session expired")
      const current = new URL(callback)
      current.search = new URL(req.originalUrl, "https://example.invalid").search
      const tokens = await client.authorizationCodeGrant(config, current, {
        expectedState: prior.state,
        expectedNonce: prior.nonce,
        pkceCodeVerifier: prior.verifier,
        idTokenExpected: true,
      })
      entry.employee = identity(provider, tokens.claims())
      await Attempt.create(entry)
      res.cookie(cookie, token, { ...options, sameSite: "strict", maxAge: 300000 })
      return res.redirect(process.env.CLIENT_URL + "/")
    }
    entry.state = opaque()
    entry.nonce = opaque()
    entry.verifier = client.randomPKCECodeVerifier()
    const url = client.buildAuthorizationUrl(config, {
      redirect_uri: callback,
      scope: "openid",
      response_type: "code",
      nonce: entry.nonce,
      state: entry.state,
      code_challenge: await client.calculatePKCECodeChallenge(entry.verifier),
      code_challenge_method: "S256",
    })
    await Attempt.create(entry)
    res.cookie(cookie, token, { ...options, maxAge: 300000 })
    res.redirect(url.href)
  } catch {
    res.clearCookie(cookie, options)
    res.redirect(process.env.CLIENT_URL + "/?sso=failed")
  }
}
module.exports = { providers, list, identity, pending, consume, handle }
