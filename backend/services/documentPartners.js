const crypto = require("node:crypto")
const mongoose = require("mongoose")
const { requireValue } = require("./workspace")
const Grant = mongoose.model(
  "LockerGrant",
  new mongoose.Schema({
    _id: String,
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    verifier: String,
    expires: { type: Date, expires: 0 },
  }),
)
const base = "https://api.digitallocker.gov.in/public/oauth2/"
const digest = (value) => crypto.createHash("sha256").update(value).digest("base64url")
const guid = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
function available(env = process.env) {
  const production = env.NODE_ENV === "production"
  return {
    locker: Boolean(
      production &&
      env.DIGILOCKER_ENABLED === "true" &&
      env.DIGILOCKER_CLIENT_ID &&
      env.DIGILOCKER_CLIENT_SECRET &&
      env.CLIENT_URL?.startsWith("https://"),
    ),
    signature: Boolean(
      production &&
      env.DOCUSIGN_ENABLED === "true" &&
      env.DOCUSIGN_TOKEN &&
      guid.test(env.DOCUSIGN_ACCOUNT_ID) &&
      /^https:\/\/[a-z0-9-]+\.docusign\.net$/.test(env.DOCUSIGN_ORIGIN),
    ),
  }
}
async function json(transport, url, options) {
  try {
    const result = await transport(url, {
      ...options,
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    })
    if (result.ok) return await result.json()
  } catch {
    /* Do not include token responses or request details in errors. */
  }
  requireValue(false, "Partner request failed", 502)
}
async function status(id, env = process.env, transport = fetch) {
  requireValue(available(env).signature, "Signature lookup disabled", 403)
  requireValue(typeof id === "string" && guid.test(id), "Enter an envelope UUID")
  const data = await json(
    transport,
    env.DOCUSIGN_ORIGIN + "/restapi/v2.1/accounts/" + env.DOCUSIGN_ACCOUNT_ID + "/envelopes/" + id,
    { headers: { Authorization: "Bearer " + env.DOCUSIGN_TOKEN } },
  )
  requireValue(data.envelopeId === id && typeof data.status === "string", "Envelope unavailable", 502)
  return { status: data.status.slice(0, 40) }
}
const redirect = (env) => env.CLIENT_URL + "/locker-return"
async function start(req, res) {
  const env = process.env
  requireValue(available().locker && req.body.confirm === true, "DigiLocker unavailable", 403)
  const state = crypto.randomBytes(32).toString("hex")
  const verifier = crypto.randomBytes(48).toString("base64url")
  await Grant.create({
    _id: digest(state),
    owner: req.user._id,
    verifier,
    expires: new Date(Date.now() + 300000),
  })
  const query = new URLSearchParams({
    response_type: "code",
    client_id: env.DIGILOCKER_CLIENT_ID,
    redirect_uri: redirect(env),
    state,
    code_challenge: digest(verifier),
    code_challenge_method: "S256",
  })
  res.set("Cache-Control", "no-store").json({ url: base + "1/authorize?" + query })
}
async function issued(code, verifier, env = process.env, transport = fetch) {
  const token = await json(transport, base + "1/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      client_id: env.DIGILOCKER_CLIENT_ID,
      client_secret: env.DIGILOCKER_CLIENT_SECRET,
      redirect_uri: redirect(env),
    }),
  })
  requireValue(typeof token.access_token === "string" && token.access_token, "Authorization failed", 502)
  const list = await json(transport, base + "2/files/issued", {
    headers: { Authorization: "Bearer " + token.access_token },
  })
  requireValue(Array.isArray(list.items), "Unexpected document response", 502)
  return list.items.map((item) => ({
    name: String(item.name || "").slice(0, 200),
    issuer: String(item.issuer || "").slice(0, 200),
  }))
}
async function finish(req, res) {
  const { code, state } = req.body
  requireValue(available().locker, "DigiLocker disabled", 403)
  requireValue(
    typeof state === "string" &&
      /^[a-f0-9]{64}$/.test(state) &&
      typeof code === "string" &&
      code.length > 0 &&
      code.length <= 2000,
  )
  const grant = await Grant.findOneAndDelete({
    _id: digest(state),
    owner: req.user._id,
    expires: { $gt: new Date() },
  })
  requireValue(grant, "Authorization expired", 403)
  res.set("Cache-Control", "no-store").json({ items: await issued(code, grant.verifier) })
}
module.exports = { available, status, start, finish, issued }
