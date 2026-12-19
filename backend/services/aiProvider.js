// Callers supply only allowlisted topic words or public skill names.
function configured(env = process.env) {
  return (
    env.AI_ENABLED === "true" &&
    env.AI_PROVIDER === "openai-compatible" &&
    Boolean(env.AI_MODEL && env.AI_API_KEY && env.AI_BASE_URL?.startsWith("https://"))
  )
}
async function complete(instruction, words, env = process.env, transport = fetch) {
  if (!configured(env)) throw Error("AI provider unavailable")
  const response = await transport(env.AI_BASE_URL.replace(/\/$/, "") + "/chat/completions", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + env.AI_API_KEY },
    body: JSON.stringify({
      model: env.AI_MODEL,
      messages: [
        { role: "system", content: instruction },
        { role: "user", content: words },
      ],
    }),
  })
  if (!response.ok) throw Error("Provider unavailable")
  const value = (await response.json()).choices?.[0]?.message?.content
  if (typeof value !== "string" || value.length > 5000) throw Error("Unexpected provider response")
  return value.trim()
}
const catalogue = [
  "JavaScript",
  "TypeScript",
  "Node.js",
  "React",
  "Python",
  "PostgreSQL",
  "MongoDB",
  "SQL",
  "C#",
  "C++",
  "Java",
  "Kubernetes",
  "AWS",
  "Azure",
  "Excel",
  "Power BI",
  "HTML",
  "CSS",
  "Tailwind CSS",
  "Docker",
  "Git",
  "Machine Learning",
  "Human Resources",
]
async function aliases(skills, env = process.env, transport = fetch) {
  const names = catalogue.filter((name) => skills.some((s) => s.toLowerCase() === name.toLowerCase()))
  if (!names.length || !configured(env)) return []
  try {
    const result = JSON.parse(
      await complete(
        'Suggest established alternative spellings or abbreviations only. Return JSON array of {"skill":"exact input","alias":"short variant"}. No related technologies or explanations.',
        JSON.stringify(names),
        env,
        transport,
      ),
    )
    if (!Array.isArray(result)) return []
    return result
      .filter(
        (item) =>
          names.includes(item?.skill) &&
          typeof item.alias === "string" &&
          /^[a-z0-9][a-z0-9.+# -]{1,35}$/i.test(item.alias) &&
          item.alias.toLowerCase() !== item.skill.toLowerCase(),
      )
      .slice(0, 40)
      .map(({ skill, alias }) => ({ skill, alias }))
  } catch {
    return []
  }
}
module.exports = { complete, configured, aliases }
