// Keep creation and deletion identical. Cross-site cookies require an HTTPS deployment.
function sessionCookie(env = process.env) {
  const secure = env.NODE_ENV === "production"
  return {
    httpOnly: true,
    secure,
    sameSite: secure && env.COOKIE_SAME_SITE === "none" ? "none" : "strict",
    path: "/",
  }
}

module.exports = sessionCookie
