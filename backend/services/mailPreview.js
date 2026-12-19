const nodemailer = require("nodemailer")
const { categories } = require("../models/Notification")
const User = require("../models/User")
const crypto = require("node:crypto")
const smtp = require("./smtp")

const {
  createOtp,
  RESEND_COOLDOWN
} = require("./activationOtp")

const headings = {
  Welcome: "Welcome to VividNex",
  Activation: "Activate your employee account",
  Reset: "Reset your password",
  Onboarding: "Your onboarding checklist",
  Leave: "Review your leave request",
  Attendance: "Check your attendance record",
  Task: "Your task board has changed",
  Interview: "Review your interview schedule",
  Payroll: "Check your payslip in the secure portal",
  Review: "Your performance review",
  Training: "Your learning schedule",
  Document: "Review your document library",
  Asset: "Equipment and warranty update",
  Birthday: "Birthday wishes from VividNex",
  Anniversary: "Celebrating your work anniversary",
  Expense: "Track your expense claim",
  Helpdesk: "Check your support queue",
  Announcement: "News from VividNex",
  Holiday: "Your holiday calendar",
  Exit: "Review your clearance checklist",
  Shift: "Your shift roster has changed",
}

// Escape HTML characters

function escape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

// Existing notification email templates

function render(category, message, url) {
  if (!categories.includes(category)) {
    throw new Error("Invalid template")
  }

  let link = ""

  if (
    typeof url === "string" &&
    /^https?:\/\//.test(url) &&
    URL.canParse(url)
  ) {
    const parsed = new URL(url)

    if (!parsed.username && !parsed.password) {
      link = parsed.href
    }
  }

  const action = link
    ? `<p><a href="${escape(link)}">Continue in VividNex</a></p>`
    : ""

  return {
    subject: `VividNex HRMS · ${headings[category]}`,

    text: link
      ? message + "\n\nContinue in VividNex: " + link
      : message,

    html: `
      <main style="font:16px Arial;color:#172b4d">
        <h1 style="color:#0052b4">VividNex HRMS</h1>
        <h2>${headings[category]}</h2>
        <p>${escape(message)}</p>
        ${action}
      </main>
    `,
  }
}

// Professional employee activation email

function renderActivation(account, otp, url) {
  return {
    subject: "VividNex HRMS - Account Activation OTP",

    text: `
Hello ${account.name},

Welcome to VividNex HRMS!

Your Employee ID: ${account.employeeId}

Your account activation OTP is: ${otp}

This OTP is valid for 5 minutes.

Activate your account:
${url}

Do not share your OTP with anyone.

If you did not expect this invitation,
please contact your HR administrator.

Regards,
VividNex HR Management Team
    `,

    html: `
<!DOCTYPE html>
<html>
<body style="
  margin:0;
  padding:24px 10px;
  background:#f4f6f9;
  font-family:Arial,sans-serif;
  color:#172b4d;
">

  <div style="
    max-width:560px;
    margin:auto;
    background:#ffffff;
    border:1px solid #e5e7eb;
    border-radius:12px;
    overflow:hidden;
  ">

    <div style="
      background:#123b75;
      padding:28px;
      text-align:center;
      color:white;
    ">

      <h1 style="margin:0;font-size:28px;">
        VividNex HRMS
      </h1>

      <p style="margin:8px 0 0;font-size:14px;">
        Human Resource Management System
      </p>

    </div>

    <div style="padding:30px;">

      <h2 style="color:#123b75;margin-top:0;">
        Verify Your Account
      </h2>

      <p>
        Hello <strong>${escape(account.name)}</strong>,
      </p>

      <p style="line-height:1.7;">
        Welcome to VividNex HRMS!
        Your employee account has been created successfully.
        Please verify your account using the OTP below.
      </p>

      <div style="
        background:#f1f5f9;
        padding:16px;
        border-radius:8px;
        margin:20px 0;
      ">
        <strong>Employee ID:</strong>
        ${escape(account.employeeId)}
      </div>

      <p style="
        text-align:center;
        color:#64748b;
      ">
        YOUR ONE-TIME PASSWORD
      </p>

      <div style="
        background:#eef4ff;
        border:1px dashed #2563eb;
        border-radius:10px;
        padding:24px 10px;
        text-align:center;
        font-size:34px;
        font-weight:bold;
        letter-spacing:8px;
        color:#123b75;
      ">
        ${escape(otp)}
      </div>

      <p style="
        text-align:center;
        font-size:14px;
        color:#dc2626;
      ">
        This OTP is valid for 5 minutes.
      </p>

      <div style="
        text-align:center;
        margin:30px 0;
      ">

        <a href="${escape(url)}" style="
          display:inline-block;
          background:#123b75;
          color:#ffffff;
          text-decoration:none;
          padding:15px 30px;
          border-radius:8px;
          font-weight:bold;
        ">
          Activate Your Account
        </a>

      </div>

      <div style="
        background:#fff8e6;
        border-left:4px solid #eab308;
        padding:14px;
        font-size:13px;
        line-height:1.6;
      ">
        <strong>Security Notice:</strong><br>
        Never share your OTP with anyone.
        If you did not expect this invitation,
        please contact your HR administrator.
      </div>

      <p style="
        margin-top:25px;
        line-height:1.6;
      ">
        Regards,<br>
        <strong>VividNex HR Management Team</strong>
      </p>

    </div>

    <div style="
      background:#f1f5f9;
      padding:20px;
      text-align:center;
      font-size:12px;
      color:#64748b;
    ">
      This is an automated email. Please do not reply.
      <br><br>
      &copy; ${new Date().getFullYear()} VividNex HRMS.
      All rights reserved.
    </div>

  </div>

</body>
</html>
    `,
  }
}

// Existing email preview

function preview(category, message, url) {
  const mail = nodemailer.createTransport({
    jsonTransport: true,
    disableFileAccess: true,
    disableUrlAccess: true,
  })

  return mail.sendMail({
    to: "preview@example.invalid",
    from: "VividNex <hr@example.invalid>",
    ...render(category, message, url),
  })
}

// Existing notification delivery

async function deliver(category, message, url, filter) {
  if (!smtp.enabled()) {
    return module.exports.preview(category, message, url)
  }

  if (url && new URL(url).origin !== process.env.CLIENT_URL) {
    throw new Error("Invalid mail origin")
  }

  const account = await User.findOne(filter)
    .select("email")
    .lean()

  if (account) {
    await smtp.send(
      account.email,
      render(category, message, url)
    )
  }
}

// OTP-based activation email delivery

async function activation(url) {
  let stage = "initialization"

  try {
    console.log("[Activation] Email process started")

    // Validate activation token

    stage = "token_validation"

    const parsed = new URL(url)
    const token = parsed.hash.slice(1)

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      throw new Error("Invalid activation link")
    }

    // Check SMTP configuration

    stage = "smtp_configuration"

    if (!smtp.enabled()) {
      console.warn("[Activation] SMTP disabled - preview mode")

      return module.exports.preview(
        "Activation",
        "Use this private link to activate your account.",
        url
      )
    }

    console.log("[Activation] SMTP enabled")

    // Validate activation URL

    stage = "url_validation"

    if (
      parsed.origin !== process.env.CLIENT_URL ||
      parsed.username ||
      parsed.password ||
      parsed.pathname !== "/activate"
    ) {
      throw new Error("Invalid activation URL")
    }

    // Hash activation token

    stage = "token_hashing"

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex")

    // Generate new OTP

    stage = "otp_generation"

    const { otp, fields } = await createOtp()

    console.log("[Activation] OTP generated")

    // Store OTP with atomic cooldown

    stage = "database_update"

    const account = await User.findOneAndUpdate(
      {
        activationToken: hashedToken,
        activationExpires: { $gt: new Date() },
        accountActivated: false,
        isDeleted: { $ne: true },

        $or: [
          {
            activationOtpSentAt: {
              $exists: false
            }
          },
          {
            activationOtpSentAt: null
          },
          {
            activationOtpSentAt: {
              $lte: new Date(
                Date.now() - RESEND_COOLDOWN
              )
            }
          }
        ]
      },
      {
        $set: fields
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    )
      .select("name email employeeId")
      .lean()

    if (!account) {
      console.error(
        "[Activation] Account unavailable or OTP cooldown active"
      )

      return false
    }

    console.log("[Activation] OTP stored successfully")

    // Use centralized SMTP recipient configuration

    stage = "recipient_validation"

    if (!smtp.recipientAllowed(account.email)) {
      console.error(
        "[Activation] Recipient is not authorized"
      )

      return false
    }

    // Generate email template

    stage = "email_rendering"

    const content = renderActivation(
      account,
      otp,
      parsed.href
    )

    // Send OTP email

    stage = "smtp_delivery"

    console.log("[Activation] Sending OTP email")

    await smtp.send(
      account.email,
      content
    )

    console.log(
      "[Activation] OTP email sent successfully"
    )

    return true

  } catch (error) {
    console.error("[Activation] Email failed", {
      stage,
      name: error.name,
      code: error.code || "UNKNOWN",
      responseCode: error.responseCode || null
    })

    return false
  }
}

module.exports = {
  preview,
  activation,
  deliver,
}