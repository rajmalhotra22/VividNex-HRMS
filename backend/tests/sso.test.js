const test = require("node:test")
const assert = require("node:assert/strict")
const { identity, providers } = require("../services/sso")
test("OIDC requires exact issuer and pre-linked subject, never email matching", async () => {
  const client = await import("openid-client")
  assert.ok(await client.calculatePKCECodeChallenge(client.randomPKCECodeVerifier()))
  const id = "a".repeat(24)
  const env = {
    SSO_ENABLED: "true",
    SSO_SUBJECTS: JSON.stringify({ GOOGLE: { external: id } }),
    GOOGLE_CLIENT_ID: "client",
    GOOGLE_CLIENT_SECRET: "secret",
    CLIENT_URL: "https://example.invalid",
  }
  const [provider] = providers(env)
  assert.equal(identity(provider, { iss: provider.issuer, sub: "external" }), id)
  assert.throws(() => identity(provider, { iss: "different", sub: "external" }))
  assert.throws(() => identity(provider, { iss: provider.issuer, sub: "unknown", email: "external" }))
  assert.throws(() => providers({ ...env, SSO_SUBJECTS: "{}" }))
})
