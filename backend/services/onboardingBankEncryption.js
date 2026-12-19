const crypto = require("node:crypto")

function getEncryptionKey() {
  const configured = process.env.ONBOARDING_BANK_ENCRYPTION_KEY
  if (!configured) {
    const error = new Error("Bank detail encryption is not configured")
    error.status = 503
    throw error
  }

  let key
  if (/^[a-f0-9]{64}$/i.test(configured)) {
    key = Buffer.from(configured, "hex")
  } else if (/^[A-Za-z0-9+/]{43}=$/.test(configured)) {
    key = Buffer.from(configured, "base64")
    if (key.toString("base64") !== configured) key = null
  }

  if (!key || key.length !== 32) {
    const error = new Error("Bank detail encryption configuration is invalid")
    error.status = 503
    throw error
  }
  return key
}

function encryptAccountNumber(accountNumber) {
  const key = getEncryptionKey()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv)
  const ciphertext = Buffer.concat([
    cipher.update(accountNumber, "utf8"),
    cipher.final()
  ])
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64")
  }
}

function decryptAccountNumber(encrypted) {
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(encrypted.iv, "base64")
  )
  decipher.setAuthTag(Buffer.from(encrypted.authTag, "base64"))
  return Buffer.concat([
    decipher.update(Buffer.from(encrypted.ciphertext, "base64")),
    decipher.final()
  ]).toString("utf8")
}

module.exports = { decryptAccountNumber, encryptAccountNumber, getEncryptionKey }
