const { Worker, isMainThread, parentPort, workerData } = require("node:worker_threads")
const { matchesFileSignature } = require("./onboardingStorage")
function extract(source, skills = [], aliases = []) {
  const lines = source
    .split(/\r?\n/)
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 2000)
  const fields = {},
    evidence = {}
  const patterns = {
    name: /^(?:full )?name\s*:\s*(.{1,100})$/i,
    email: /([\w.+-]+@[\w.-]+\.[a-z]{2,})/i,
    phone: /(?:phone|mobile|tel)\s*:?\s*(\+?[\d ()-]{8,20})/i,
    skills: /^(?:technical )?skills\s*:\s*(.+)/i,
    education: /^education\s*:\s*(.+)/i,
    experience: /^(?:total )?experience\s*:\s*(\d+(?:\.\d+)?)\s*(?:years?|yrs?)\b/i,
    currentCompany: /^current (?:company|employer)\s*:\s*(.+)/i,
  }
  for (const line of lines)
    for (const [key, re] of Object.entries(patterns)) {
      const value = line.match(re)?.[1]
      if (value && !fields[key]) {
        fields[key] = value.slice(0, 500)
        evidence[key] = line.slice(0, 600)
      }
    }
  const sections = {}
  let section
  for (const line of lines) {
    const header = line.match(
      /^(certifications?|projects?|(?:professional )?summary|employment(?: history)?|work experience|timeline|education|(?:technical )?skills)(?:\s*:\s*(.*)|$)/i,
    )
    if (header) {
      section = header[1].toLowerCase()
      if (!sections[section]) sections[section] = []
      if (!header[2]) continue
    } else if (/^[a-z ]{2,40}:/i.test(line)) section = null
    if (section && sections[section].length < 10)
      sections[section].push((header?.[2] || line).slice(0, 400))
  }
  const supporting = lines
    .filter((l) => /^(?:certification|project|summary|employment|experience|20\d\d\b)/i.test(l))
    .slice(0, 25)
    .map((l) => l.slice(0, 500))
  const skillLines = sections.skills || sections["technical skills"] || []
  if (skillLines.length) {
    fields.skills = skillLines
      .map((line) => line.replace(/^[-•*]\s*/, ""))
      .join(", ")
      .slice(0, 500)
    evidence.skills = skillLines.join("\n").slice(0, 600)
  }
  // Literal job terms only. A mention is not a proficiency rating.
  const normalize = (value) =>
    " " +
    value
      .toLowerCase()
      .replace(/\.(?=\s|$)/g, "")
      .split(/[^\p{L}\d.+#-]+/u)
      .filter(Boolean)
      .join(" ") +
    " "
  const indexed = lines.map(normalize)
  const matches = [],
    missing = []
  for (const skill of skills) {
    const term = normalize(skill)
    const index = indexed.findIndex((line) => line.includes(term))
    if (index < 0 || !term.trim()) missing.push(skill)
    else {
      const position = lines[index].toLowerCase().indexOf(skill.toLowerCase())
      matches.push({
        skill,
        excerpt: lines[index].slice(Math.max(0, position - 100), Math.max(0, position) + 250),
      })
    }
  }
  const suggestions = []
  for (const { skill, alias } of aliases) {
    if (!missing.some((s) => s.toLowerCase() === skill.toLowerCase())) continue
    const term = normalize(alias)
    const index = indexed.findIndex((line) => line.includes(term))
    if (index >= 0) suggestions.push({ skill, alias, excerpt: lines[index].slice(0, 600) })
  }
  return { fields, evidence, supporting, sections, missing, matches, suggestions }
}
async function read(buffer, extension) {
  if (!matchesFileSignature(buffer, extension)) throw Error("File signature mismatch")
  if (extension === ".docx") {
    const mammoth = require("mammoth")
    return (await mammoth.extractRawText({ buffer }, { externalFileAccess: false })).value
  }
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs")
  const task = pdf.getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
    useSystemFonts: false,
    disableFontFace: true,
    verbosity: 0,
  })
  try {
    const doc = await task.promise
    if (doc.numPages > 30) throw Error("Too many pages")
    const pages = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const { items } = await page.getTextContent()
      pages.push(items.map((i) => (i.str || "") + (i.hasEOL ? "\n" : " ")).join(""))
    }
    return pages.join("\n")
  } finally {
    await task.destroy()
  }
}
function parse(file, skills, aliases = []) {
  const extension = require("node:path").extname(file.originalname).toLowerCase()
  if (![".pdf", ".docx"].includes(extension)) throw Error("Unsupported file")
  return new Promise((resolve, reject) => {
    const worker = new Worker(__filename, {
      workerData: { buffer: file.buffer, extension, skills, aliases },
      resourceLimits: { maxOldGenerationSizeMb: 128 },
    })
    const timer = setTimeout(() => {
      worker.terminate()
      reject(Error("Timeout"))
    }, 12000)
    worker.once("message", resolve)
    worker.once("error", reject)
    worker.once("exit", (code) => {
      clearTimeout(timer)
      if (code) reject(Error("Extraction stopped"))
    })
  })
}
if (!isMainThread)
  read(Buffer.from(workerData.buffer), workerData.extension).then((source) => {
    if (!source.trim()) throw Error("No readable text")
    parentPort.postMessage(extract(source.slice(0, 100000), workerData.skills, workerData.aliases))
  })
module.exports = { extract, parse }
