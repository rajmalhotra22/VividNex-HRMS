function recipientAllowed(to, env = process.env) {
  if (typeof to !== "string" || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to))
    return false
  if (env.NODE_ENV === "production") {
    return env.BREVO_ALLOWED_RECIPIENT === undefined ||
      to.toLowerCase() === env.BREVO_ALLOWED_RECIPIENT.trim().toLowerCase()
  }
  // Retain a single designated test mailbox during migration. SMTP overrides are transport-specific.
  const mailbox = env.BREVO_TEST_RECIPIENT || env.SMTP_TEST_RECIPIENT
  return env.NODE_ENV === "development" && to.toLowerCase() === mailbox?.trim().toLowerCase()
}

function settings(env = process.env) {
  if (env.MAIL_MODE !== "brevo") return null

  if (
    !env.BREVO_API_KEY?.trim() || /\s/.test(env.BREVO_API_KEY) ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(env.BREVO_FROM || "") ||
    (env.NODE_ENV === "production" && env.BREVO_ALLOWED_RECIPIENT !== undefined &&
      !recipientAllowed(env.BREVO_ALLOWED_RECIPIENT, env))
  ) {
    throw new Error("Invalid Brevo configuration")
  }

  return {
    apiKey: env.BREVO_API_KEY,
    sender: {
      name: "VividNex HRMS",
      email: env.BREVO_FROM,
    },
  }
}

async function send(to, content) {
  const config = settings()

  if (!config || process.env.NODE_TEST_CONTEXT || process.env.NODE_ENV === "test") {
    throw new Error("Brevo unavailable")
  }

  if (!recipientAllowed(to)) {
    throw new Error("Invalid email recipient")
  }

  const response = await fetch(
    "https://api.brevo.com/v3/smtp/email",
    {
      method: "POST",
      redirect: "error",
      headers: {
        "api-key": config.apiKey,
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: config.sender,
        to: [{ email: to }],
        subject: content.subject,
        htmlContent: content.html,
        textContent: content.text,
      }),
      signal: AbortSignal.timeout(15000),
    }
  )

  if (response.status !== 201) throw new Error("Brevo delivery failed")
  const result = await response.json()
  if (typeof result?.messageId !== "string" || !result.messageId.trim())
    throw new Error("Brevo acceptance not confirmed")
}

module.exports = { settings, recipientAllowed, send }
