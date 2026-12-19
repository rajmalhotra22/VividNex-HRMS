const test = require("node:test")
const assert = require("node:assert/strict")
const { decryptAccountNumber, encryptAccountNumber, getEncryptionKey } = require("../services/onboardingBankEncryption")

test("bank encryption requires a valid environment key and round-trips synthetic account data", () => {
  const previous = process.env.ONBOARDING_BANK_ENCRYPTION_KEY
  delete process.env.ONBOARDING_BANK_ENCRYPTION_KEY
  assert.throws(() => getEncryptionKey(), (error) => error.status === 503)
  process.env.ONBOARDING_BANK_ENCRYPTION_KEY = Buffer.alloc(32, 0x5a).toString("base64")
  const encrypted = encryptAccountNumber("123456789012")
  assert.notEqual(encrypted.ciphertext, "123456789012")
  assert.equal(decryptAccountNumber(encrypted), "123456789012")
  process.env.ONBOARDING_BANK_ENCRYPTION_KEY = "not-a-valid-key"
  assert.throws(() => encryptAccountNumber("123456789012"), (error) => error.status === 503)
  if (previous === undefined) delete process.env.ONBOARDING_BANK_ENCRYPTION_KEY
  else process.env.ONBOARDING_BANK_ENCRYPTION_KEY = previous
})
