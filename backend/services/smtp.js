// SMTP delivery with configurable local testing

function settings(env = process.env) {
  if (env.MAIL_MODE !== "smtp") return null

  const localTest =
    env.NODE_ENV === "development" &&
    env.SMTP_LOCAL_TEST === "true"

  if (env.NODE_ENV !== "production" && !localTest) {
    return null
  }

  const port = Number(env.SMTP_PORT)

  if (
    ![465, 587].includes(port) ||
    !/^[a-z0-9.-]+$/i.test(env.SMTP_HOST || "") ||
    !env.SMTP_USER ||
    !env.SMTP_PASSWORD ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(env.SMTP_FROM || "") ||
    !(
      env.CLIENT_URL?.startsWith("https://") ||
      (localTest && env.CLIENT_URL === "http://localhost:5173")
    ) ||
    new URL(env.CLIENT_URL).origin !== env.CLIENT_URL
  ) {
    throw new Error("Invalid SMTP configuration")
  }

  return {
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: true,

    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
    },

    disableFileAccess: true,
    disableUrlAccess: true,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  }
}

function enabled() {
  return (
    !process.env.NODE_TEST_CONTEXT &&
    Boolean(settings())
  )
}

// Check whether recipient is allowed

function recipientAllowed(to) {
  if (
    typeof to !== "string" ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(to)
  ) {
    return false
  }

  if (process.env.NODE_ENV === "production") {
    return true
  }

  if (
    process.env.NODE_ENV === "development" &&
    process.env.SMTP_LOCAL_TEST === "true" &&
    process.env.SMTP_ALLOW_ALL_RECIPIENTS === "true"
  ) {
    return true
  }

  const allowedRecipients = [
    process.env.SMTP_USER,
    process.env.SMTP_TEST_RECIPIENT,
  ]
    .filter(Boolean)
    .map(email => email.trim().toLowerCase())

  return allowedRecipients.includes(
    to.trim().toLowerCase()
  )
}

// Send email

async function send(to, content) {
  if (!enabled()) {
    throw new Error("Mail unavailable")
  }

  if (!recipientAllowed(to)) {
    throw new Error("Unauthorized email recipient")
  }

  const client = require("nodemailer")
    .createTransport(settings())

  let lastError

  try {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await client.sendMail({
          ...content,

          from: {
            name: "VividNex HRMS",
            address: process.env.SMTP_FROM,
          },

          to: {
            address: to,
          },
        })

        console.log("SMTP email accepted successfully")

        return

      } catch (error) {
        lastError = error

        console.error(
          `SMTP attempt ${attempt + 1} failed:`,
          error.code || "UNKNOWN"
        )

        const retryable =
          error.responseCode >= 400 &&
          error.responseCode < 500

        if (!retryable || attempt === 2) break

        const delay =
          1000 * Math.pow(2, attempt) +
          Math.floor(Math.random() * 500)

        await new Promise(resolve =>
          setTimeout(resolve, delay)
        )
      }
    }

    throw lastError

  } finally {
    client.close()
  }
}

module.exports = {
  settings,
  enabled,
  send,
  recipientAllowed,
}