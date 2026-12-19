const { today } = require("./workspace")
const patterns = {
  policy: /policy|policies|niyam/i,
  holiday: /holiday|festival|chutti kab/i,
  leave: /leave|chh?utt?i/i,
  attendance: /attendance|punch|haz[i]?ri|check.in/i,
  payroll: /payslip|salary|payroll|tankha/i,
  task: /task|kaam/i,
  training: /training|course|learning/i,
  onboarding: /onboarding|joining/i,
  document: /document|dastavez/i,
  roster: /roster|shift|duty/i,
  expense: /expenses?|reimburse|claims?|travel advance/i,
  ticket: /ticket|helpdesk|complaint/i,
}
function match(question) {
  return Object.keys(patterns).find((k) => patterns[k].test(question)) || "help"
}
// Only known topic words may leave the server. Provider output is an enum, never a function call.
async function classify(question) {
  const local = { intent: match(question), mode: "Structured FAQ · non-AI" }
  const provider = require("./aiProvider")
  if (!provider.configured()) return local
  const words = question
    .toLowerCase()
    .split(/\s+/)
    .filter((word) =>
      /^(expense|expenses|claim|claims|reimbursement|shift|shifts|roster|leave|holiday|time|off|ticket|salary|document|payslip|training|task|work|onboarding|policy|kaam|course|check|attendance|balance|complaint|joining|helpdesk|punch|pay|chutti)$/.test(
        word,
      ),
    )
  if (!words.length) return local
  try {
    const intent = await provider.complete(
      "Classify the topic with exactly one word: " + Object.keys(patterns).join(", "),
      words.join(" "),
    )
    if (Object.hasOwn(patterns, intent))
      return { intent, mode: "AI topic routing · verified workspace lookup" }
  } catch {
    return local
  }
  return local
}
async function answer(user, question, intent) {
  const employee = user._id
  if (intent === "leave") {
    const balances = await require("../controllers/leaveController").getBalanceData(
      employee,
      +today().slice(0, 4),
    )
    return balances.map((b) => b.type + " · " + b.available + " days available").join("\n")
  }
  if (intent === "holiday") {
    const { Holiday } = require("../models/Holiday")
    const holidays = await Holiday.find({
      archived: false,
      date: { $gte: today() },
      department: { $in: ["", user.department] },
      ...require("../models/Holiday").eligibility(user.employeeId),
    })
      .sort({ date: 1 })
      .limit(5)
    return holidays.map((h) => h.date + " · " + h.title + " (" + h.kind + ")").join("\n")
  }
  if (intent === "policy") {
    if (user.role === "Manager") return "Contact HR for approved policy access."
    const assignment =
      user.role === "Employee"
        ? await require("../models/Onboarding")
            .findOne({ employee })
            .sort({ createdAt: -1 })
            .select("templateSnapshot.requiredPolicies")
            .lean()
        : null
    const assigned = assignment?.templateSnapshot?.requiredPolicies || []
    const policies = await require("../models/CompanyPolicy")
      .find({ active: true })
      .select("title currentVersion versions.content versions.version versions.effectiveDate")
      .lean()
    const terms = question
      .toLowerCase()
      .split(/\W+/)
      .filter((t) => t.length > 2 && !["policy", "policies", "the", "what"].includes(t))
    return policies

      .map((p) => {
        const required = assigned.find((item) => String(item.policy) === String(p._id))
        const visible = required?.version ?? p.currentVersion
        const version = p.versions.find((v) => v.version === visible && v.effectiveDate <= new Date())
        if (!version) return ""
        const body = version.content || ""
        const index = terms
          .map((term) => body.toLowerCase().indexOf(term))
          .filter((n) => n >= 0)
          .sort((a, b) => a - b)[0]
        if (terms.length && index === undefined && !terms.some((t) => p.title.toLowerCase().includes(t)))
          return ""
        const start = Math.max(0, (index || 0) - 120)
        return version
          ? p.title +
              " · v" +
              version.version +
              " · effective " +
              require("../utils/attendanceTime").getIndiaDate(version.effectiveDate) +
              "\n" +
              (body.slice(start, start + 600) || "See the attachment in Onboarding.")
          : ""
      })
      .filter(Boolean)
      .slice(0, 3)
      .join("\n")
  }
  if (intent === "roster") {
    const shifts = await require("../models/Roster")
      .Roster.find({ employee, ends: { $gt: new Date() } })
      .sort({ starts: 1 })
      .select("date shift starts ends")
      .limit(5)
      .lean()
    const stamp = (date) =>
      date.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    return shifts
      .map((row) => row.shift + " · " + stamp(row.starts) + " – " + stamp(row.ends) + " IST")
      .join("\n")
  }
  if (intent === "ticket")
    return (await require("../models/Ticket").Ticket.find({ employee }).sort({ updatedAt: -1 }).limit(5))
      .map((t) => t.code + " · " + t.status)
      .join("\n")
  const lookups = {
    expense: ["Expense", { employee }, "kind date status"],
    attendance: ["Attendance", { employee }, "date status workMode"],
    payroll: ["Payroll", { employee }, "month status"],
    training: ["LearningEnrollment", { employee }, "status progressPercentage dueDate"],
    task: ["Task", { assignedTo: employee, isDeleted: false }, "title status dueDate"],
    onboarding: [
      "Onboarding",
      { employee, active: true, status: { $ne: "Draft" } },
      "onboardingNumber status",
    ],
    document: [
      "ManagedDocument",
      { employee, archivedAt: null },
      "category verificationStatus expiryDate",
    ],
  }
  if (!Object.hasOwn(lookups, intent))
    return "Ask about your shifts, claims, leave balance, attendance, documents, training, tasks, onboarding, payslip, tickets, holidays or company policies."
  const [name, filter, fields] = lookups[intent]
  const rows = await require("../models/" + name)
    .find(filter)
    .select(fields)
    .sort({ updatedAt: -1 })
    .limit(5)
    .lean()
  if (intent === "document") {
    for (const row of rows)
      if (row.expiryDate && row.expiryDate < new Date()) row.verificationStatus = "Expired"
  }
  return rows
    .map((row) =>
      fields
        .split(" ")
        .map((f) =>
          row[f] instanceof Date
            ? row[f].toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })
            : row[f],
        )
        .filter((v) => v != null)
        .join(" · "),
    )
    .join("\n")
}
module.exports = { answer, classify, match }
