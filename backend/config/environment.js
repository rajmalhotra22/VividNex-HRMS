function validate(env) {
  const invalid = []
  const production = env.NODE_ENV === "production"
  if (env.MAIL_MODE && !["preview", "smtp", "brevo"].includes(env.MAIL_MODE)) invalid.push("MAIL_MODE")
  try { require("../services/smtp").settings(env) } catch { invalid.push("SMTP configuration") }
  try { require("../services/brevo").settings(env) } catch { invalid.push("Brevo configuration") }
  if (env.COOKIE_SAME_SITE && env.COOKIE_SAME_SITE !== "strict" &&
      !(production && env.COOKIE_SAME_SITE === "none")) invalid.push("COOKIE_SAME_SITE")
  try { require("../services/sso").providers(env) } catch { invalid.push("SSO configuration") }
  const port = Number(env.PORT || 5001)
  if (!Number.isInteger(port) || port < 1 || port > 65535) invalid.push("PORT")
  if (!/^mongodb(?:\+srv)?:\/\//.test(env.MONGO_URI || "")) invalid.push("MONGO_URI")
  if (!env.JWT_SECRET || (production && Buffer.byteLength(env.JWT_SECRET) < 32))
    invalid.push("JWT_SECRET")
  try {
    const origin = env.CLIENT_URL || (production ? "" : "http://localhost:5173")
    const url = new URL(origin)
    if (
      url.origin !== origin ||
      !["http:", "https:"].includes(url.protocol) ||
      (production && url.protocol !== "https:")
    )
      throw Error()
  } catch {
    invalid.push("CLIENT_URL")
  }
  if (env.DOCUMENT_STORAGE_PROVIDER && !["local","azure","gridfs"].includes(env.DOCUMENT_STORAGE_PROVIDER))
    invalid.push("DOCUMENT_STORAGE_PROVIDER")
  if (
    env.AI_ENABLED === "true" &&
    (!env.AI_MODEL ||
      env.AI_PROVIDER !== "openai-compatible" ||
      !env.AI_API_KEY ||
      !env.AI_BASE_URL?.startsWith("https://"))
  )
    invalid.push("AI configuration")
  if(env.DOCUMENT_STORAGE_PROVIDER === "azure") {
    try {require("../services/blobStorage").container(env.AZURE_DOCUMENT_CONTAINER_SAS)}
    catch {invalid.push("AZURE_DOCUMENT_CONTAINER_SAS")}
  }
  if (env.TRUST_PROXY_HOPS && !/^[0-9]$/.test(env.TRUST_PROXY_HOPS)) invalid.push("TRUST_PROXY_HOPS")
  for (const variable of ["DIGILOCKER_ENABLED","DOCUSIGN_ENABLED","SSO_ENABLED","HOLIDAY_PUBLISH", "LOGIN_CAPTCHA", "ATTENDANCE_IMPORT", "NOTIFICATIONS_ENABLED", "AI_ENABLED"]) {
    if (env[variable] && !["true", "false"].includes(env[variable])) invalid.push(variable)
  }
  if (
    env.ACTIVITY_SIGNING_KEY &&
    (Buffer.byteLength(env.ACTIVITY_SIGNING_KEY) < 32 || env.ACTIVITY_SIGNING_KEY === env.JWT_SECRET)
  )
    invalid.push("ACTIVITY_SIGNING_KEY")
  if(env.MFA_ENCRYPTION_KEY && (!/^[a-f0-9]{64}$/i.test(env.MFA_ENCRYPTION_KEY) || [env.JWT_SECRET,env.ACTIVITY_SIGNING_KEY,env.ONBOARDING_BANK_ENCRYPTION_KEY].includes(env.MFA_ENCRYPTION_KEY)))invalid.push("MFA_ENCRYPTION_KEY")
  if(env.PASSWORD_MAX_AGE_DAYS && !/^(0|[1-9][0-9]{0,3})$/.test(env.PASSWORD_MAX_AGE_DAYS)) invalid.push("PASSWORD_MAX_AGE_DAYS")
  if(production) {
    const partners=require("../services/documentPartners").available(env)
    if(env.DIGILOCKER_ENABLED==="true" && !partners.locker)invalid.push("DigiLocker configuration")
    if(env.DOCUSIGN_ENABLED==="true" && !partners.signature)invalid.push("DocuSign configuration")
  }
  if (invalid.length) throw Object.assign(new Error("Invalid environment"), { invalid })
  return port
}
module.exports = { validate }
