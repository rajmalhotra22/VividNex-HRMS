const smtp = require("./smtp")
const brevo = require("./brevo")

function enabled() {
  if (process.env.NODE_TEST_CONTEXT || process.env.NODE_ENV === "test") return false

  if (process.env.MAIL_MODE === "brevo") {
    return Boolean(brevo.settings())
  }

  return smtp.enabled()
}

function recipientAllowed(to) {
  return process.env.MAIL_MODE === "brevo" ? brevo.recipientAllowed(to) : smtp.recipientAllowed(to)
}

async function send(to, content) {
  if (!enabled()) {
    throw new Error("Email service unavailable")
  }

  if (!recipientAllowed(to)) {
    throw new Error("Unauthorized email recipient")
  }

  if (process.env.MAIL_MODE === "brevo") {
    return brevo.send(to, content)
  }

  return smtp.send(to, content)
}

module.exports = {
  enabled,
  recipientAllowed,
  send,
}
