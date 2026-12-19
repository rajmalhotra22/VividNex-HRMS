const test = require("node:test")
const assert = require("node:assert/strict")
const { extract, parse } = require("../services/resume")
test("resume keeps evidence, leaves missing fields blank and does not rank", () => {
  const result = extract("Education: BA\nSkills: React, HTML\nProject: Calendar", ["React", "SQL"])
  assert.deepEqual(result.fields, { education: "BA", skills: "React, HTML" })
  assert.deepEqual(result.missing, ["SQL"])
  assert.equal(result.evidence.education, "Education: BA")
  assert.equal(result.score, undefined)
})
test("reject mismatched signatures in the extraction worker", async () => {
  await assert.rejects(parse({ originalname: "bad.docx", buffer: Buffer.from("invalid") }, []))
})

test("multiline skill evidence preserves punctuation and avoids substring matches", () => {
  const result = extract("Technical Skills\n• C++\n- Node.js\nProjects: Used C# and React.", [
    "C++",
    "C#",
    "Node.js",
    "React",
    "Java",
    "C",
  ])
  assert.equal(result.fields.skills, "C++, Node.js")
  assert.deepEqual(result.missing, ["Java", "C"])
  assert.equal(result.matches.length, 4)
  assert.match(result.matches[2].excerpt, /Node\.js/)
})
test("AI sees approved job names only and cannot add unsupported skills", async () => {
  const provider = require("../services/aiProvider")
  const env = {
    AI_ENABLED: "true",
    AI_PROVIDER: "openai-compatible",
    AI_MODEL: "mock",
    AI_API_KEY: "mock",
    AI_BASE_URL: "https://example.invalid",
  }
  let sent
  const aliases = await provider.aliases(
    ["JavaScript", "private@example.invalid"],
    env,
    async (url, options) => {
      sent = options.body
      return {
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify([
                  { skill: "JavaScript", alias: "JS" },
                  { skill: "Python", alias: "Py" },
                ]),
              },
            },
          ],
        }),
      }
    },
  )
  assert.doesNotMatch(sent, /private@example.invalid/)
  assert.equal(aliases.length, 1)
  assert.equal(extract("Skills: JS", ["JavaScript"], aliases).suggestions[0].alias, "JS")
  assert.deepEqual(extract("Skills: Java", ["JavaScript"], aliases).suggestions, [])
  assert.deepEqual(await provider.aliases(["JavaScript"], env, async () => ({ ok: false })), [])
})
