const test = require("node:test")
const assert = require("node:assert/strict")
const { status, issued } = require("../services/documentPartners")
test("DocuSign status reads a matching envelope only", async () => {
  const id = "11111111-1111-1111-1111-111111111111"
  const env = {
    NODE_ENV: "production",
    DOCUSIGN_ENABLED: "true",
    DOCUSIGN_ORIGIN: "https://demo.docusign.net",
    DOCUSIGN_ACCOUNT_ID: id,
    DOCUSIGN_TOKEN: "fixture",
  }
  const transport = async () => ({
    ok: true,
    json: async () => ({ status: "completed", envelopeId: id, email: "private" }),
  })
  assert.deepEqual(await status(id, env, transport), { status: "completed" })
  await assert.rejects(status("invalid", env, transport))
})
test("DigiLocker exchanges PKCE and returns no URI, identifiers or token", async () => {
  let calls = 0
  const mock = async (url, options) => {
    if (++calls === 1) {
      assert.equal(options.body.get("code_verifier"), "key")
      return { ok: true, json: async () => ({ access_token: "secret" }) }
    }
    assert.equal(options.headers.Authorization, "Bearer secret")
    return {
      ok: true,
      json: async () => ({ items: [{ name: "Certificate", issuer: "Test", uri: "private" }] }),
    }
  }
  assert.deepEqual(await issued("code", "key", { CLIENT_URL: "https://example.invalid" }, mock), [
    { name: "Certificate", issuer: "Test" },
  ])
})
