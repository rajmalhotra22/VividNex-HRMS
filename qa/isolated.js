// Disposable integration suite. No dotenv import and no external database option.
const assert = require("node:assert/strict")
const { randomBytes } = require("node:crypto")
const fs = require("node:fs/promises")
const path = require("node:path")
const os = require("node:os")
const { once } = require("node:events")
const { MongoMemoryReplSet } = require("mongodb-memory-server-core")
const { createRequire } = require("node:module")
const backend = createRequire(path.resolve(__dirname, "../backend/server.js"))
const mongoose = backend("mongoose")
const express = backend("express")
const password = randomBytes(20).toString("hex")
const accounts = {}
const cookies = {}
let origin
async function request(id, url, body, status, method = body ? "POST" : "GET") {
  const file = body instanceof FormData
  const response = await fetch(origin + "/api/" + url, {
    method,
    redirect: "error",
    headers: {
      cookie: cookies[id] || "",
      ...(!file && body ? { "content-type": "application/json" } : {}),
    },
    body: file ? body : JSON.stringify(body),
  })
  const data = response.headers.get("content-type")?.includes("application/json")
    ? await response.json()
    : await response.text()
  assert.ok(
    status ? response.status === status : response.ok,
    `${method} ${url} (${id}) returned ${response.status} ${data?.message || ""}`,
  )
  if (url === "auth/login" && response.ok) cookies[id] = response.headers.get("set-cookie").split(";")[0]
  return data
}
async function seed() {
  const User = backend("./models/User")
  for (const [id, role] of Object.entries({
    A: "Admin",
    H: "HR",
    M: "Manager",
    E: "Employee",
    Z: "Employee",
  })) {
    accounts[id] = await User.create({
      employeeId: "QA" + id,
      name: "Synthetic " + role,
      email: id + "@example.invalid",
      role,
      department: id === "Z" ? "QA Other" : "QA Team",
      joiningDate: new Date("2020-01-01"),
      password,
    })
    await request(id, "auth/login", {
      employeeId: id === "E" ? "e@example.invalid" : "QA" + id,
      password,
    })
  }
  await backend("./models/Department").create({
    name: "QA Team",
    head: accounts.M._id,
    createdBy: accounts.A._id,
  })
}
async function exercise() {
  await request(null, "documents", undefined, 401)
  await request("E", "v1/profile")
  await request("H", "onboarding/options")
  await request("M", "onboarding/probation")
  await request("E", "integrations/holidays", {}, 403)
  await request("A", "integrations/holidays", { destination: "Outlook", confirm: true }, 400)
  assert.deepEqual((await request("A", "integrations")).available, [])
  await request("E", "integrations/signature", {}, 403)
  await request("A", "integrations/signature", {}, 403)
  await request("E", "integrations/locker/start", { confirm: true }, 403)
  await request(null, "auth/sso/GOOGLE", undefined, 404)
  await request(null, "auth/login", { federated: true, employeeId: "QA E" }, 401)
  await request("E", "reports", undefined, 403)
  const { zipSync, strToU8 } = require("../frontend/node_modules/fflate")
  const docx = zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "word/document.xml": strToU8(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
        ["Skills: React, SQL", "Projects", "Test calendar", "Certifications: Test only"]
          .map((line) => "<w:p><w:r><w:t>" + line + "</w:t></w:r></w:p>")
          .join("") +
        "</w:body></w:document>",
    ),
  })
  const cv = new FormData()
  cv.append(
    "resume",
    new Blob([docx], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }),
    "synthetic.docx",
  )
  await request("E", "recruitment/parse", cv, 403)
  const parsed = await request("H", "recruitment/parse", cv)
  assert.equal(parsed.fields.skills, "React, SQL")
  assert.deepEqual(parsed.sections.projects, ["Test calendar"])
  assert.deepEqual(parsed.sections.certifications, ["Test only"])
  assert.equal(parsed.score, undefined)
  console.log("PASS local DOCX evidence, employee denial")
  assert.ok(
    (await request("M", "employees?department=QA%20Other")).employees.every(
      (e) => e.department === "QA Team",
    ),
  )
  const upload = new FormData()
  upload.append("files", new Blob(["%PDF-1.4\n%%EOF"], { type: "application/pdf" }), "private.pdf")
  upload.append("title", "Synthetic document")
  upload.append("category", "Education")
  const doc = (await request("E", "documents", upload)).documents[0]
  assert.ok(!doc.versions[0].storageKey)
  await request("Z", "documents/" + doc._id + "/download", undefined, 403)
  await request("E", "documents/" + doc._id + "/preview")
  await request("H", "documents/" + doc._id + "/verify", { status: "Verified" }, 200, "PATCH")
  await request("E", "documents/" + doc._id, { expiryDate: "2030-02-01" }, 200, "PUT")
  assert.equal(
    (await request("E", "documents/" + doc._id)).document.verificationStatus,
    "Pending Verification",
  )
  const resource = "documents/" + doc._id
  await request("M", resource + "/archive", { confirm: true }, 403, "PATCH")
  await request("H", "documents/requirements/Education", { dueWithinDays: 30 }, 200, "PUT")
  const compliance = async () => (await request("E", "documents/requirements/me")).requirements[0].status
  assert.equal(await compliance(), "Pending Verification")
  const replacement = new FormData()
  replacement.append(
    "file",
    new Blob(["%PDF-1.4\n%replacement\n%%EOF"], { type: "application/pdf" }),
    "second.pdf",
  )
  const revised = (await request("E", resource + "/versions", replacement)).document
  assert.equal(revised.versions.length, 2)
  assert.ok(revised.versions.every((v) => !v.storageKey))
  await request("E", resource + "/download?version=1", undefined, 200)
  await request("H", resource + "/download?version=1", undefined, 200)
  await request("Z", resource + "/download?version=1", undefined, 403)
  await request("M", resource + "/history", undefined, 403)
  const originalHistory = await request("H", resource + "/history")
  assert.equal(originalHistory.document._id, doc._id)
  assert.equal(originalHistory.versions.length, 2)
  assert.ok(originalHistory.versions.every((version) => !("storageKey" in version)))
  await request("H", resource + "/verify", { status: "Verified" }, 200, "PATCH")
  assert.equal(await compliance(), "Verified")
  const hold = { held: true, reference: "QA-review" }
  await request("H", resource + "/hold", hold, 403, "PATCH")
  await request("A", resource + "/hold", hold, 204, "PATCH")
  await request("E", "documents?view=held", undefined, 403)
  assert.equal((await request("H", "documents?view=held")).documents.length, 1)
  await request("H", resource + "/archive", { confirm: true }, 409, "PATCH")
  await request("E", resource, { title: "Blocked change" }, 409, "PUT")
  await request(
    "H",
    resource + "/verify",
    { status: "Rejected", remarks: "Review needed" },
    409,
    "PATCH",
  )
  await request("A", resource + "/hold", { ...hold, held: false }, 204, "PATCH")
  assert.equal((await request("H", resource + "/history")).holdHistory.length, 2)
  await request(
    "H",
    resource + "/verify",
    { status: "Resubmission Required", remarks: "Review needed" },
    200,
    "PATCH",
  )
  await request("H", resource + "/archive", { confirm: true }, 200, "PATCH")
  await request("E", resource, undefined, 404)
  assert.equal(await compliance(), "Missing")
  const { notify } = backend("./services/notifications")
  await Promise.all([1, 2].map(() => notify(accounts.E._id, "Task", "unique", "Test notice")))
  const notices = await request("E", "notifications")
  assert.equal(notices.unread, 1)
  await request("Z", "notifications/" + notices.items[0]._id, {}, 404, "PATCH")
  await request("E", "notifications/all", {}, 204, "PATCH")
  assert.equal((await request("E", "notifications")).unread, 0)
  for (const attempt of [1, 2]) {
    const stream = await fetch(origin + "/api/notifications/stream", {
      headers: { cookie: cookies.E },
      signal: AbortSignal.timeout(5000),
    })
    const reader = stream.body.getReader()
    try {
      assert.equal(new TextDecoder().decode((await reader.read()).value), "data: refresh\n\n")
      await notify(accounts.E._id, "Task", "stream-" + attempt, "Synthetic event")
      assert.equal(new TextDecoder().decode((await reader.read()).value), "data: refresh\n\n")
    } finally {
      await reader.cancel()
    }
  }
  assert.equal((await request("E", "notifications")).unread, 2)
  const inboxPath = "notifications/" + (await request("E", "notifications")).items[0]._id
  await request("E", inboxPath, { archive: true }, 204, "PATCH")
  assert.equal((await request("E", "notifications?archived=true")).total, 1)
  await request("Z", inboxPath, { restore: true }, 404, "PATCH")
  await request("E", inboxPath, { restore: true }, 204, "PATCH")
  assert.equal((await request("E", "notifications?archived=true")).total, 0)
  console.log("PASS auth, directory, document version, compliance, archive and SSE reconnect")
  await request("E", "helpdesk", {
    category: "Confidential",
    priority: "High",
    description: "Synthetic ticket",
  })
  const ticket = (await request("H", "helpdesk")).items[0]
  await request("H", "helpdesk/" + ticket._id, { action: "Private note", note: "Internal only" })
  assert.equal((await request("E", "helpdesk")).items[0].history.length, 0)
  assert.equal((await request("Z", "helpdesk")).items.length, 0)
  await request("H", "helpdesk/articles", { title: "Temporary policy", body: "Synthetic FAQ" })
  const faq = "helpdesk/articles/" + (await request("E", "helpdesk")).articles[0]._id + "/archive"
  await request("E", faq, {}, 403)
  await request("H", faq, {})
  assert.equal((await request("E", "helpdesk")).articles.length, 0)
  await request("H", "helpdesk/sla", { priority: "Urgent", hours: 1 })
  const updateTicket = (id, action, extra = {}) =>
    request(id, "helpdesk/" + ticket._id, { action, ...extra })
  await updateTicket("H", "Assign", { agent: "QAH" })
  await updateTicket("H", "Escalate", { note: "Needs attention" })
  assert.ok(new Date((await request("H", "helpdesk")).items[0].due) > new Date())
  await updateTicket("H", "Resolve", { note: "Answered" })
  await updateTicket("E", "Reopen", { note: "One more question" })
  await updateTicket("H", "Resolve", { note: "Answered again" })
  await updateTicket("E", "Confirm")
  await updateTicket("E", "Rate", { rating: 5 })
  await request("E", "helpdesk/" + ticket._id, { action: "Rate", rating: 1 }, 403)
  const { Ticket } = backend("./models/Ticket")
  const batch = await Ticket.insertMany(
    Array.from({ length: 26 }, (_, i) => ({
      employee: accounts.E._id,
      code: "QA-TEST-" + i,
      priority: "Normal",
      category: "IT",
      description: "Fixture [literal] " + i,
      due: new Date(0),
    })),
  )
  const search = "helpdesk?priority=Normal&status=Open&q=%5Bliteral%5D"
  const first = await request("E", search)
  const second = await request("E", search + "&page=2")
  assert.equal(first.total, 26)
  assert.equal(first.overdue, 26)
  assert.equal(first.items.length, 25)
  assert.equal(second.items.length, 1)
  assert.equal(new Set([...first.items, ...second.items].map((t) => t._id)).size, 26)
  assert.equal((await request("Z", search)).total, 0)
  await request("E", "helpdesk?page=-1", undefined, 400)
  await Ticket.deleteMany({ _id: { $in: batch.map((t) => t._id) } })
  console.log("PASS scoped ticket search, paging and overdue counts")
  await request("E", "expenses", { category: "Travel", kind: "Travel", paise: 1 }, 400)
  await request("E", "expenses", {
    category: "Hotel",
    kind: "Travel",
    paise: 1234,
    date: "2024-02-02",
    purpose: "Training",
    center: "QA",
  })
  let claim = (await request("E", "expenses")).items[0]
  const claims = backend("./models/Expense").collection
  const sample = await claims.insertMany(
    Array.from({ length: 251 }, () => ({
      employee: accounts.E._id,
      employeeId: "QAE",
      center: "BatchTest",
      category: "Hotel",
      date: "2020-01-01",
      paise: 125,
      status: "Draft",
      createdAt: new Date(),
    })),
  )
  try {
    const last = await request("E", "expenses?q=BatchTest&page=11")
    assert.equal(last.total, 251)
    assert.equal(last.items.length, 1)
    assert.equal(last.amounts.Draft, 251 * 125)
    const csv = await request("E", "expenses/export.csv?q=BatchTest")
    assert.equal(csv.trim().split("\r\n").length, 252)
    assert.doesNotMatch(await request("H", "expenses/export.csv?q=BatchTest"), /QAE/)
    assert.equal((await request("Z", "expenses?q=BatchTest")).total, 0)
  } finally {
    await claims.deleteMany({ _id: { $in: Object.values(sample.insertedIds) } })
  }
  const expensePath = "expenses/" + claim._id
  const edit = { ...claim, version: claim.__v, center: "Revised" }
  await request("Z", expensePath, edit, 409, "PUT")
  await request("E", expensePath, edit, 204, "PUT")
  await request("E", expensePath, edit, 409, "PUT")
  claim = (await request("E", "expenses")).items[0]
  assert.equal(claim.center, "Revised")
  const receipt = new FormData()
  receipt.append("version", String(claim.__v))
  receipt.append("file", new Blob(["%PDF-1.4\n%%EOF"], { type: "application/pdf" }), "receipt.pdf")
  await request("E", expensePath + "/receipts", receipt)
  const file = (await request("E", "expenses")).items[0].receipts[0]
  assert.ok(!file.key)
  await request("E", expensePath + "/receipts/" + file._id)
  await request("H", expensePath + "/receipts/" + file._id, undefined, 404)
  await request("Z", expensePath + "/receipts/" + file._id, undefined, 404)
  for (const [id, action] of [
    ["E", "Submit"],
    ["M", "Manager Approval"],
    ["H", "Finance Approval"],
    ["A", "Approve"],
  ])
    await request(id, "expenses/" + claim._id, { action })
  await request("H", "rosters/templates", {
    name: "Night",
    kind: "Night",
    start: "22:00",
    end: "06:00",
    grace: 10,
    breakMinutes: 30,
    overtime: 15,
  })
  await request("H", "rosters", { employeeId: "QAE", date: "2025-03-04", shift: "Night" })
  await request("M", "rosters", { employeeId: "QAE", date: "2025-03-04", shift: "Night" }, 409)
  const start = "2090-02-06"
  const rotation = {
    start,
    department: "QA Team",
    weeks: 1,
    off: "0,6",
    employees: "QAE",
    sequence: "Night",
  }
  await request("Z", "rosters/rotation", rotation, 403)
  assert.equal((await request("M", "rosters/rotation", rotation)).count, 5)
  await request("M", "rosters/rotation", rotation, 409)
  const leave = backend("./models/Leave").collection
  const synthetic = await leave.insertOne({
    employee: accounts.E._id,
    status: "Approved",
    workingDates: ["2091-01-02"],
  })
  try {
    await request("H", "rosters", { employeeId: "QAE", date: "2091-01-01", shift: "Night" }, 409)
  } finally {
    await leave.deleteOne({ _id: synthetic.insertedId })
  }
  const offer = (await request("E", "rosters?from=" + start)).items[0]
  await request("H", "rosters/templates", {
    name: "Day",
    kind: "Morning",
    start: "09:00",
    end: "17:00",
    grace: 0,
    breakMinutes: 30,
    overtime: 15,
  })
  await request("H", "rosters", { employeeId: "QAM", date: offer.date, shift: "Day" })
  const participant = (await request("M", "rosters?from=" + start)).items.find(
    (r) => r.employeeId === "QAM",
  )
  const swap = (row) => "rosters/" + row._id + "/swap"
  await request("E", swap(offer), { action: "Invite", employeeId: "QAM" })
  await request("H", swap(offer), { action: "Approve" }, 403)
  await request("M", swap(participant), { action: "Accept" })
  await request("M", swap(offer), { action: "Approve" }, 403)
  // Two independent reviewers race from opposite sides of the same swap.
  const decisions = await Promise.all(
    [
      ["H", offer],
      ["A", participant],
    ].map(async ([id, assignment]) => {
      const response = await fetch(origin + "/api/" + swap(assignment), {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cookies[id] },
        body: JSON.stringify({ action: "Approve" }),
      })
      return response.status
    }),
  )
  assert.deepEqual(decisions.sort(), [204, 403])
  const counterpart = (await request("M", "rosters?from=" + start)).items.find(
    (r) => r._id === participant._id,
  )
  assert.equal(counterpart.shift, "Night")
  assert.ok(!counterpart.swap?.peer)
  const swapped = (await request("E", "rosters?from=" + start)).items[0]
  assert.equal(swapped.shift, "Day")
  assert.ok(!swapped.swap?.peer)
  const directory = backend("./models/User")
  await directory.updateOne({ _id: accounts.E._id }, { department: "QA Other" })
  try {
    assert.ok(!(await request("M", "rosters?from=" + start)).items.some((r) => r.employeeId === "QAE"))
    assert.equal((await request("M", "expenses")).items.length, 0)
    await request("M", expensePath + "/receipts/" + file._id, undefined, 404)
    await request("M", "rosters/" + offer._id, { date: "2091-02-01" }, 404)
  } finally {
    await directory.updateOne({ _id: accounts.E._id }, { department: "QA Team" })
  }
  console.log("PASS weekly rotation, rollback, independent swap approval")
  await request("H", "engagement", { kind: "Pulse", body: "Synthetic survey" })
  const anniversaries = async () =>
    (await request("Z", "calendar?start=2028-01-01&end=2028-01-02")).events.filter((e) =>
      e.title.startsWith("Work anniversary"),
    )
  assert.equal((await anniversaries()).length, 0)
  await request("E", "engagement/visibility", { visible: true })
  assert.deepEqual(await anniversaries(), [
    { date: "2028-01-01", title: "Work anniversary · Synthetic Employee" },
  ])
  await request("E", "engagement/visibility", { visible: false })
  assert.equal((await anniversaries()).length, 0)
  const survey = (await request("E", "engagement")).items[0]
  await request("E", "engagement/" + survey._id + "/respond", { score: 6 })
  await request("E", "engagement/" + survey._id + "/respond", { score: 9 }, 409)
  assert.equal((await request("H", "engagement")).items[0].summary, null)
  await request("A", "assets", { assetId: "TEST-1", assetName: "Test device", category: "Laptop" })
  const asset = (await request("E", "assets")).items[0]
  await request("E", "assets/export.csv", undefined, 403)
  assert.ok((await request("A", "assets/export.csv")).includes(asset.assetId))
  assert.equal((await request("E", "assets?q=Available")).available, 1)
  assert.equal((await request("E", "engagement?q=Pulse")).total, 1)
  const evidence = "assets/" + asset._id + "/evidence"
  const invoice = new FormData()
  invoice.append("file", new Blob(["%PDF-1.4\n%%EOF"], { type: "application/pdf" }), "invoice.pdf")
  invoice.append("kind", "Invoice")
  await request("E", evidence, invoice, 403)
  await request("H", evidence, invoice)
  const attachment = (await request("A", "assets")).items[0].evidence[0]
  assert.deepEqual(Object.keys(attachment).sort(), ["_id", "kind", "name"])
  assert.ok(!(await request("E", "assets")).items[0].evidence)
  await request("E", evidence + "/" + attachment._id, undefined, 403)
  await request("H", evidence + "/" + attachment._id)
  await request("H", "assets/" + asset._id, { action: "Assign", employeeId: "QAE" })
  await request("A", "assets/" + asset._id, { action: "Assign", employeeId: "QAZ" }, 403)
  const device = "assets/" + asset._id
  await request("E", device, { action: "Acknowledge" })
  await request("H", device, { action: "Transfer", employeeId: "QAZ" })
  await request("E", device, { action: "Acknowledge" }, 403)
  await request("Z", device, { action: "Acknowledge" })
  await request("H", device, { action: "Return", note: "Inspected" })
  await request("A", device, { action: "Maintenance", note: "Repair" })
  await request("A", device, { action: "Available", note: "Tested" })
  await request("E", device, { action: "Request" })
  await request("H", device, { action: "Approve" })
  await request("H", device, { action: "Allocate" })
  await request("H", "engagement", { kind: "Event", date: "2090-01-01", body: "Future meeting" })
  const eventPath = "engagement/" + (await request("E", "engagement?q=Future")).items[0]._id + "/respond"
  await request("E", eventPath, { action: "Join" })
  await request("E", eventPath, { action: "Join" }, 409)
  await request("E", eventPath, { action: "Withdraw" })
  assert.equal((await request("E", "engagement?q=Future")).items[0].count, 0)
  await request("H", "organization", { employeeId: "QAM", manager: "QAH" })
  await request("H", "organization", { employeeId: "QAH", manager: "QAM" }, 400)
  await request("A", "calendar", { kind: "Company", title: "Fixture closure", date: "2025-01-01" })
  assert.deepEqual((await request("E", "calendar?start=2025-01-01&end=2025-01-31")).holidays, [
    "2025-01-01",
  ])
  await request("H", "calendar", {
    date: offer.date,
    kind: "Regional",
    title: "Test closure",
    region: "Synthetic region",
    department: "QA Team",
  })
  const calendarPath = "calendar?start=" + offer.date + "&end=" + offer.date
  assert.equal((await request("A", calendarPath)).items[0].conflicts, 2)
  assert.deepEqual((await request("E", calendarPath)).holidays, [offer.date])
  assert.deepEqual((await request("Z", calendarPath)).items, [])
  const targeted = {
    kind: "Regional",
    region: "Fixture",
    department: "QA Team",
    date: offer.date,
    title: "Site closure",
    eligibleIds: "QAE",
  }
  await request("H", "calendar", { ...targeted, eligibleIds: "QAZ" }, 400)
  await request("H", "calendar", targeted)
  const limited = (await request("E", calendarPath)).items.find((h) => h.title === targeted.title)
  assert.ok(limited && !limited.eligibleIds)
  assert.equal(
    (await request("H", calendarPath)).items.find((h) => h.title === targeted.title).conflicts,
    1,
  )
  assert.ok(!(await request("M", calendarPath)).items.some((h) => h.title === targeted.title))
  assert.ok(!(await request("M", "integrations/calendar.ics")).includes(targeted.title))
  assert.ok((await request("E", "integrations/calendar.ics")).includes(targeted.title))
  const siteDate = "2090-02-20"
  await request("H", "calendar", { ...targeted, date: siteDate })
  const mixedRoster = await request("H", "rosters/rotation", {
    ...rotation,
    start: siteDate,
    employees: "QAE,QAM",
  })
  assert.equal(mixedRoster.count, 9)
  const singleDay = "calendar?start=" + siteDate + "&end=" + siteDate
  assert.deepEqual((await request("E", singleDay)).holidays, [siteDate])
  assert.deepEqual((await request("M", singleDay)).holidays, [])
  assert.ok(!(await request("Z", "integrations/calendar.ics")).includes("Test closure"))
  console.log(
    "PASS tickets, expense approvals, roster conflicts, survey privacy, assets, chart, closures",
  )
  await request("E", "corrections", {
    date: "2025-03-04",
    start: "22:00",
    end: "06:00",
    minutes: 30,
    reason: "Synthetic test",
  })
  const correction = (await request("E", "corrections")).items[0]
  await request("E", "corrections/" + correction._id, { status: "Approved", decision: "test" }, 403)
  await request("M", "corrections/" + correction._id, { status: "Approved", decision: "Reviewed" })
  assert.equal(
    (await backend("./models/Attendance").findOne({ employee: accounts.E._id })).workingSeconds,
    27000,
  )
  const policyYear = +backend("./services/workspace").today().slice(0, 4)
  const rule = { year: policyYear, type: "Casual Leave", monthly: 0, carryCap: 2, cashCap: 1 }
  await request("E", "policies/rules", rule, 403)
  await request("H", "policies/rules", rule)
  await request("H", "policies/type", { year: policyYear, type: "Optional Leave", limit: 1 })
  await Promise.all([
    request("A", "policies/type", { year: policyYear, type: "Study Leave", limit: 2 }),
    request("H", "policies/leave", {
      year: policyYear,
      "Sick Leave": 10,
      "Casual Leave": 12,
      "Paid Leave": 15,
    }),
  ])
  const adjustment = {
    year: policyYear,
    type: rule.type,
    employeeId: "QAE",
    days: 1.5,
    action: "Carry",
    reference: "QA-CARRY",
  }
  await request("H", "policies/credits", adjustment)
  await request("H", "policies/credits", { ...adjustment, reference: "QA-OVER" }, 409)
  await request("H", "policies/credits", {
    ...adjustment,
    action: "Encash",
    days: 0.5,
    reference: "QA-CASH",
  })
  await request(
    "H",
    "policies/credits",
    { ...adjustment, action: "Encash", days: 0.5, reference: "QA-CASH" },
    409,
  )
  const credit = (await request("E", "leaves/balance")).balances
  assert.equal(credit.find((b) => b.type === rule.type).available, 13)
  assert.equal(credit.find((b) => b.type === "Optional Leave").available, 1)
  console.log("PASS policy caps, custom type, carry and encashment ledger")
  assert.equal(credit.find((b) => b.type === "Study Leave").available, 2)
  const races = await Promise.all(
    ["A", "H"].map(async (id) => {
      const response = await fetch(origin + "/api/policies/credits", {
        method: "POST",
        headers: { cookie: cookies[id], "content-type": "application/json" },
        body: JSON.stringify({ ...adjustment, reference: "QA-RACE-" + id, days: 0.5 }),
      })
      return response.status
    }),
  )
  assert.deepEqual(races.sort(), [201, 409])
  const finalBalance = (await request("E", "leaves/balance")).balances.find((b) => b.type === rule.type)
  assert.equal(finalBalance.carried, 2)
  console.log("PASS concurrent approvals respect cap and preserve new types")
  const half = {
    startDate: "2092-01-07",
    endDate: "2092-01-07",
    leaveType: "Casual Leave",
    portion: "Morning",
    reason: "Synthetic fixture",
  }
  await request("E", "leaves/apply", { ...half, endDate: "2092-01-08" }, 400)
  const application = (await request("E", "leaves/apply", half)).leave
  assert.equal(application.totalDays, 0.5)
  const review = "leaves/" + application._id + "/review"
  await request("H", review, { action: "Approve" }, 400, "PUT")
  await request("M", review, { action: "Approve" }, 200, "PUT")
  await request("H", review, { action: "Approve" }, 200, "PUT")
  const balance = backend("./controllers/leaveController").getBalanceData
  assert.equal((await balance(accounts.E._id, 2092))[0].used, 0.5)
  assert.ok(
    !(await backend("./models/Attendance").exists({ employee: accounts.E._id, date: half.startDate })),
  )
  await request("E", "leaves/" + application._id + "/cancel", {}, 200, "PUT")
  assert.equal((await balance(accounts.E._id, 2092))[0].used, 0)
  console.log("PASS half-day leave approval, balance, cancellation")
  const full = { ...half, portion: "Full", startDate: "2092-01-08", endDate: "2092-01-08" }
  const competing = (await request("E", "leaves/apply", full)).leave
  const approval = "leaves/" + competing._id + "/review"
  await request("M", approval, { action: "Approve" }, 200, "PUT")
  const race = await Promise.all(
    [
      ["H", approval, "PUT", { action: "Approve" }],
      ["M", "rosters", "POST", { employeeId: "QAE", date: full.startDate, shift: "Day" }],
    ].map(
      async ([id, url, method, body]) =>
        (
          await fetch(origin + "/api/" + url, {
            method,
            headers: { cookie: cookies[id], "content-type": "application/json" },
            body: JSON.stringify(body),
          })
        ).status,
    ),
  )
  assert.ok(race.includes(409) && race.some((n) => n === 200 || n === 201))
  const lookup = { employee: accounts.E._id, date: full.startDate }
  const committed = [
    await backend("./models/Attendance").exists(lookup),
    await backend("./models/Roster").Roster.exists(lookup),
  ]
  assert.equal(committed.filter(Boolean).length, 1)
  console.log("PASS concurrent leave and roster approval")
  const event = {
    employeeId: "QAE",
    eventId: "TEST-01",
    date: "2025-01-16",
    start: "09:00",
    end: "17:30",
    minutes: 30,
  }
  await request("H", "corrections/import", [event], 403)
  process.env.ATTENDANCE_IMPORT = "true"
  try {
    await request("E", "corrections/import", [event], 403)
    await request("H", "corrections/import", [{ ...event, unexpected: true }], 400)
    await request("H", "corrections/import", [event])
    await request("H", "corrections/import", [event], 409)
    const imported = (await request("A", "corrections")).items.find((c) => c.date === event.date)
    assert.equal(imported.status, "Pending")
    await request("H", "corrections/" + imported._id, { status: "Approved", decision: "Test" }, 403)
    await request("A", "corrections/" + imported._id, { status: "Approved", decision: "Test" })
  } finally {
    process.env.ATTENDANCE_IMPORT = "false"
  }
  await request("H", "policies/templates", { name: "Synthetic", basicSalary: 120, bonus: 0.25 })
  const template = (await request("H", "policies")).templates[0]
  const run = {
    template: template._id,
    version: template.updatedAt,
    month: "2024-10",
    employeeIds: ["QAE", "QAZ"],
  }
  await request("M", "policies/batch", run, 403)
  await request("H", "policies/batch", { ...run, employeeIds: ["QAE", "QAE"] }, 400)
  assert.equal((await request("H", "policies/batch", run)).prepared, 2)
  await request("H", "policies/batch", { ...run, employeeIds: ["QAE", "QAM"] }, 409)
  const Pay = backend("./models/Payroll")
  assert.equal(await Pay.countDocuments({ month: run.month }), 2)
  const originalPay = await Pay.findOne({ month: run.month })
  assert.equal(originalPay.netSalary, 120.25)
  const revision = { basicSalary: 125, version: originalPay.updatedAt }
  await request("H", "payroll/" + originalPay._id, revision, 200, "PUT")
  await request("H", "payroll/" + originalPay._id, revision, 400, "PUT")
  assert.equal((await Pay.findById(originalPay._id)).auditLog.at(-1).priorAmounts.netSalary, 120.25)
  console.log("PASS batch drafts, atomic conflict and revision snapshots")
  const pay = (
    await request("H", "payroll/generate", {
      employeeId: "QAE",
      month: "2025-03",
      basicSalary: 100,
      arrears: 2,
      professionalTax: 1.25,
    })
  ).payroll
  await request("H", "policies/" + pay._id + "/approve", { version: pay.updatedAt }, 409)
  const journalPath = "policies/journal?month=" + pay.month
  await request("M", journalPath, undefined, 403)
  await request("H", journalPath, undefined, 404)
  const reviewPeriod = "policies/deductions?month=" + pay.month
  await request("M", reviewPeriod, undefined, 403)
  assert.equal((await request("H", reviewPeriod)).rows.length, 0)
  await request("A", "policies/deductions", {
    month: pay.month,
    department: "QA Team",
    jurisdiction: "Synthetic",
    reference: "QA-J",
  })
  assert.equal((await request("A", reviewPeriod)).rows[0].records, 0)
  const include = { action: "Include in payroll", month: pay.month }
  await request("E", expensePath, include, 403)
  await request("H", expensePath, include)
  await request("H", expensePath, include, 403)
  await request("H", expensePath, { action: "Remove from payroll" })
  await request("H", expensePath, include)
  const pending = await backend("./models/Payroll").findById(pay._id)
  const reserve = backend("./services/reimbursements").reserve
  const staleExpense = await backend("./models/Expense").findById(claim._id)
  staleExpense.__v--
  await assert.rejects(reserve(staleExpense, accounts.H, null, true), (err) => err.status === 409)
  assert.equal((await Pay.findById(pay._id)).reimbursementPaise, 1234)
  assert.equal(pending.reimbursementPaise, 1234)
  assert.equal(pending.netSalary, pay.netSalary)
  await request("A", "policies/" + pay._id + "/approve", { version: pay.updatedAt }, 409)
  await request("A", "policies/" + pay._id + "/approve", { version: pending.updatedAt })
  await request("H", expensePath, { action: "Remove from payroll" }, 409)
  await request("H", expensePath, { action: "Record reimbursement", reference: "INVALID" }, 403)
  assert.equal((await request("H", reviewPeriod)).rows[0].professionalTax, 1.25)
  const journal = await request("H", journalPath)
  assert.equal(
    journal.lines.reduce((sum, r) => sum + r.debitPaise - r.creditPaise, 0),
    0,
  )
  assert.equal(journal.lines.find((r) => r.account === "Reimbursement payable").creditPaise, 1234)
  console.log("PASS private receipts, draft editing, payroll reconciliation and review locks")
  await request("H", "payroll/" + pay._id, { basicSalary: 1 }, 400, "PUT")
  await request("E", "assistant", { question: "Meri chutti balance" })
  assert.match((await request("E", "assistant")).messages[0].reply, /days available/)
  await request("E", "assistant", { question: "My upcoming shifts" })
  assert.match((await request("E", "assistant")).messages.at(-1).reply, /Day · .*IST/)
  await request("E", "assistant", { question: "My expense claims" })
  assert.equal((await request("E", "assistant")).messages.at(-1).intent, "expense")
  assert.deepEqual((await request("Z", "assistant")).messages, [])
  const policy = await backend("./models/CompanyPolicy").create({
    title: "Synthetic policy",
    createdBy: accounts.A._id,
    currentVersion: 2,
    versions: [1, 2].map((version) => ({
      version,
      createdBy: accounts.A._id,
      content: "Edition " + version,
      effectiveDate: new Date("2020-01-01"),
    })),
  })
  const onboarding = backend("./models/Onboarding").collection
  const record = await onboarding.insertOne({
    employee: accounts.E._id,
    templateSnapshot: { requiredPolicies: [{ policy: policy._id, version: 1 }] },
  })
  try {
    await request("E", "assistant", { question: "Synthetic policy" })
    const reply = async () => (await request("E", "assistant")).messages.at(-1).reply
    assert.match(await reply(), /Edition 1/)
    assert.doesNotMatch(await reply(), /Edition 2/)
    await policy.updateOne({ active: false })
    assert.doesNotMatch(await reply(), /Edition 1/)
  } finally {
    await onboarding.deleteOne({ _id: record.insertedId })
  }
  await request("E", "workflows", undefined, 403)
  const courses = backend("./models/LearningCourse").collection
  const course = await courses.insertOne({ title: "Synthetic onboarding", status: "Published" })
  const training = await onboarding.insertOne({
    employee: accounts.E._id,
    active: true,
    status: "In Progress",
    createdAt: new Date(),
    updatedAt: new Date(),
    templateSnapshot: { trainingCourses: [{ course: course.insertedId, mandatory: true }] },
  })
  try {
    await request("A", "workflows", {})
    const proposed = (await request("A", "workflows")).items.find((item) => item.category === "Training")
    assert.match(proposed.summary, /Review enrollment/)
    assert.ok(!proposed.message)
    const responses = await Promise.all(
      ["A", "H"].map(
        async (id) =>
          (
            await fetch(origin + "/api/workflows/" + proposed._id, {
              method: "POST",
              headers: { "content-type": "application/json", cookie: cookies[id] },
              body: JSON.stringify({ action: "Confirm" }),
            })
          ).status,
      ),
    )
    assert.deepEqual(responses.sort(), [204, 409])
    await request("A", "workflows", {})
    assert.equal(
      (await request("H", "workflows?status=Reviewed")).items.filter((item) => item._id === proposed._id)
        .length,
      1,
    )
    await request("H", "workflows?status=Unknown", undefined, 400)
  } finally {
    await onboarding.deleteOne({ _id: training.insertedId })
    await courses.deleteOne({ _id: course.insertedId })
  }
  const Workflow = mongoose.model("Workflow")
  const { Preferences, Notice, Checkpoint } = backend("./models/Notification")
  const documents = backend("./models/ManagedDocument").collection
  const recipient = accounts.E._id
  const temporary = await documents.insertOne({
    employee: recipient,
    expiryDate: new Date(Date.now() + 86400000),
    updatedAt: new Date(),
  })
  const prior = await Preferences.findOne({ recipient }).lean()
  try {
    await Preferences.updateOne({ recipient }, { $addToSet: { muted: "Document" } }, { upsert: true })
    await request("A", "workflows", {})
    const reminder = await Workflow.findOne({
      key: new RegExp("^Document/" + temporary.insertedId + "/"),
    })
    assert.ok(reminder)
    await request("A", "workflows/" + reminder._id, { action: "Confirm" })
    assert.equal((await Workflow.findById(reminder._id)).status, "Skipped")
    assert.equal(await Notice.exists({ recipient, event: "Document/workflow/" + reminder.key }), null)
  } finally {
    await documents.deleteOne({ _id: temporary.insertedId })
    if (prior) await Preferences.updateOne({ recipient }, { muted: prior.muted })
    else await Preferences.deleteOne({ recipient })
  }
  const interrupted = await Workflow.create({
    key: "test-interrupted",
    status: "Processing",
    category: "Document",
    recipient: accounts.E._id,
    message: "Fixture",
    summary: "Fixture",
  })
  const recover = "workflows/" + interrupted._id
  await request("A", recover, { action: "Recover" }, 409)
  await Workflow.collection.updateOne(
    { _id: interrupted._id },
    { $set: { updatedAt: new Date(Date.now() - 700000) } },
  )
  await request("H", recover, { action: "Recover" })
  assert.equal((await Workflow.findById(interrupted._id)).status, "Failed")
  await request("H", recover, { action: "Cancel" })
  await request("A", "trends")
  const skills = backend("./models/PerformanceSkill").collection
  const competence = new mongoose.Types.ObjectId()
  const assessedAt = new Date(Date.now() + 330 * 60000)
  assessedAt.setUTCHours(12, 0, 0, 0)
  assessedAt.setUTCDate(1)
  assessedAt.setUTCMonth(assessedAt.getUTCMonth() - 1)
  const inserted = await skills.insertMany(
    Object.values(accounts).map((account) => ({
      employee: account._id,
      competency: competence,
      assessedAt,
      assessedRating: 3,
    })),
  )
  try {
    const query = "trends?metric=Skill%20gaps&benchmark="
    assert.deepEqual((await request("H", query + "3")).rows, [])
    const counts = await request("H", query + "4")
    assert.equal(counts.rows[0].records, 5)
    assert.deepEqual(Object.keys(counts.rows[0]).sort(), ["group", "records"])
    assert.equal(counts.estimate, undefined)
    await request("H", query + "6", undefined, 400)
  } finally {
    await skills.deleteMany({ _id: { $in: Object.values(inserted.insertedIds) } })
  }
  const headcount = await request("H", "trends?metric=Headcount")
  assert.equal(headcount.valid, 12)
  assert.equal(headcount.estimate, 5)
  assert.deepEqual((await request("H", "trends?metric=Reporting%20changes")).rows, [])
  await request("A", "trends?metric=Survey%20participation")
  await request("E", "trends?metric=Headcount", undefined, 403)
  await request("E", "privacy/export", { type: "Private" }, 400)
  await request("E", "privacy/export", { type: "CSV" })
  await backend("./middleware/activity").flushActivity()
  assert.ok(
    (await request("E", "privacy?module=privacy")).logs.some(
      (r) => r.exportFormat === "CSV" && r.integrity === "Verified",
    ),
  )
  const activity = await request("E", "privacy")
  assert.ok(
    activity.logs.length > 0 &&
      activity.logs.every(
        (log) => log.integrity === "Verified" && !log.signature && log.actor === String(accounts.E._id),
      ),
  )
  const { remind, collect, catchUp } = backend("./services/notifications")
  const now = new Date()
  await collect(new Date(+now - 3600000), now)
  await remind(now)
  const before = (await request("E", "notifications")).total
  await collect(new Date(+now - 3600000), now)
  await remind(now)
  assert.equal((await request("E", "notifications")).total, before)
  const stale = new Date(+now - 72 * 3600000)
  await Checkpoint.create({ _id: "changes", through: stale })
  const missed = new Date(+now - 48 * 3600000)
  const task = await backend("./models/Task").collection.insertOne({
    assignedTo: accounts.E._id,
    isDeleted: false,
    updatedAt: missed,
    title: "Synthetic offline update",
    status: "Pending",
  })
  await catchUp(now)
  await catchUp(new Date(+now + 1000))
  const recovered = await Notice.find({ event: "Task/" + task.insertedId + "/" + +missed })
  assert.equal(recovered.length, 1)
  assert.equal(String(recovered[0].recipient), String(accounts.E._id))
  assert.equal(+(await Checkpoint.findById("changes")).through, +now + 1000)
  await backend("./models/Task").collection.deleteOne({ _id: task.insertedId })
  console.log("PASS durable notification recovery after 72 hours")
  const nomination = { kind: "Reward", employeeId: "QAE", body: "Synthetic recognition" }
  await request("E", "engagement", nomination, 400)
  await request("H", "engagement", nomination)
  const reward = (await request("A", "engagement")).items.find((p) => p.kind === "Reward")
  assert.ok(!(await request("E", "engagement")).items.some((p) => p.kind === "Reward"))
  const reviewPath = "engagement/" + reward._id + "/review"
  await request("H", reviewPath, { decision: "Approve" }, 403)
  await request("A", reviewPath, { decision: "Approve" })
  await request("A", reviewPath, { decision: "Approve" }, 409)
  assert.ok((await request("E", "engagement")).items.some((p) => p.kind === "Reward"))
  const pulse = { metric: "Engagement", group: "Survey", from: "2000-01-01", to: "2090-12-31" }
  await request("M", "reports", pulse, 400)
  assert.deepEqual((await request("H", "reports", pulse)).rows, [])
  for (const id of ["A", "M", "Z", "H"])
    await request(id, "engagement/" + survey._id + "/respond", { score: 6 })
  await request("H", "engagement/" + survey._id + "/review", {})
  const totals = (await request("H", "reports", pulse)).rows[0]
  assert.equal(totals.average, 6)
  assert.equal(totals.people, 5)
  assert.ok(!totals.voters)
  await request("H", "reports", { ...pulse, employees: ["QAE"] }, 400)
  const rate = { metric: "Attrition", group: "Department", from: "2023-01-01", to: "2023-12-31" }
  assert.deepEqual((await request("H", "reports", rate)).rows, [])
  await request("M", "reports", rate, 400)
  const cohort = Array.from({ length: 10 }, (_, i) => ({
    _id: new mongoose.Types.ObjectId(),
    employeeId: "QA-C" + i,
    email: "cohort" + i + "@example.invalid",
    department: "Synthetic cohort",
    joiningDate: new Date("2021-01-01"),
    isActive: i >= 5,
    accountActivated: false,
  }))
  const users = backend("./models/User").collection
  const exits = backend("./models/Offboarding").collection
  const keys = cohort.map((c) => c._id)
  try {
    await users.insertMany(cohort)
    await exits.insertMany(
      cohort
        .slice(0, 5)
        .map((c) => ({ employee: c._id, status: "Completed", completedAt: new Date("2023-06-01") })),
    )
    const record = (await request("H", "reports", rate)).rows[0]
    assert.equal(record.total, 50)
    assert.equal(record.people, 10)
    assert.equal(record.records, 5)
    const url = "trends?metric=Department%20attrition&department=Synthetic%20cohort"
    const month = new Date()
    month.setUTCDate(10)
    month.setUTCMonth(month.getUTCMonth() - 1)
    await exits.updateMany({ employee: { $in: keys } }, { $set: { completedAt: month } })
    const trend = await request("H", url)
    assert.equal(trend.rows[0].records, 50)
    assert.equal(trend.valid, 1)
    assert.equal(trend.estimate, undefined)
    await request("M", url, undefined, 403)
  } finally {
    await exits.deleteMany({ employee: { $in: keys } })
    await users.deleteMany({ _id: { $in: keys } })
  }
  console.log("PASS cohort attrition, survey aggregation and access controls")
  const hiring = { metric: "Hiring", group: "Month", from: "2020-01-01", to: "2020-12-31" }
  await request("H", "reports", { ...hiring, name: "Saved cohort" })
  const reportPath = "reports/" + (await request("H", "reports")).saved[0]._id
  await request("A", reportPath, undefined, 404, "DELETE")
  await request("H", reportPath, undefined, 204, "DELETE")
  assert.equal((await request("H", "reports")).saved.length, 0)
  assert.equal((await request("H", "reports", hiring)).rows[0].people, 5)
  assert.deepEqual((await request("M", "reports", hiring)).rows, [])
  await request("M", "reports", { ...hiring, metric: "Payroll" }, 400)
  await request("H", "reports", { ...hiring, metric: "Leave balance", group: "Department" })
  await request("H", "reports", {
    metric: "Payroll",
    group: "Month",
    from: "2025-01-01",
    to: "2025-12-31",
  })
  process.env.LOGIN_CAPTCHA = "true"
  try {
    const { Challenge, digest } = backend("./services/loginChallenge")
    const challenge = await request(null, "auth/challenge")
    assert.match(challenge.image, /^data:image\/png;base64,/)
    assert.ok(!challenge.digest && !challenge.answer)
    const login = { employeeId: "QAZ", password }
    await request(null, "auth/login", login, 400)
    await Challenge.updateOne({ _id: challenge.id }, { digest: digest(challenge.id, "ABC234") })
    const valid = { ...login, challengeId: challenge.id, captcha: "ABC234" }
    await request("Z", "auth/login", valid)
    await request(null, "auth/login", valid, 400)
    console.log("PASS server challenge and replay rejection")
  } finally {
    process.env.LOGIN_CAPTCHA = "false"
  }
  const { secret } = await request("Z", "auth/factor", { action: "Start", password })
  const { TOTP, Secret } = backend("otpauth")
  const otp = new TOTP({ secret: Secret.fromBase32(secret) })
  const tokenNow = otp.generate()
  const enabled = await request("Z", "auth/factor", { action: "Enable", password, code: tokenNow })
  const credentials = { employeeId: "QAZ", password }
  await request(null, "auth/login", credentials, 401)
  await request(null, "auth/login", { ...credentials, code: tokenNow }, 401)
  await request("Z", "auth/login", { ...credentials, code: enabled.recovery[0] })
  await request(null, "auth/login", { ...credentials, code: enabled.recovery[0] }, 401)
  await request("Z", "auth/factor", {
    action: "Disable",
    password,
    code: enabled.recovery[1],
  })
  assert.equal((await request("Z", "auth/factor")).enabled, false)
  process.env.PASSWORD_MAX_AGE_DAYS = "30"
  await backend("./models/User").updateOne({ _id: accounts.Z._id }, { passwordChangedAt: new Date(0) })
  const renewed = randomBytes(20).toString("hex")
  await request(null, "auth/login", credentials, 403)
  await request("Z", "auth/login", { ...credentials, newPassword: renewed, confirmation: renewed })
  process.env.PASSWORD_MAX_AGE_DAYS = "0"
  console.log("PASS TOTP, replay, single-use recovery and expired password renewal")
  const preview = backend("./services/mailPreview")
  let token
  const original = preview.preview
  preview.preview = async (c, m, url) => {
    token = url.split("#")[1]
  }
  await backend("./services/recovery").request("z@example.invalid")
  preview.preview = original
  const reset = { password, confirmation: password, token }
  await request("Z", "auth/reset", reset)
  await request("Z", "auth/reset", reset, 400)
  await request("Z", "profile", undefined, 401)
  await require("./accountFlows").accountFlows({ backend, origin, request, accounts, password })
  console.log(
    "PASS transactional attendance, pay lock, assistant, workflows, trends, privacy, reporting, reset replay and revocation",
  )
}
async function browserChecks() {
  const { chromium } = require("playwright")
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.QA_CHROME ? { channel: "chrome" } : {}),
  })
  const failures = []
  try {
    const widths = { A: 1360, E: 390, H: 1280, M: 768 }
    for (const id of process.env.QA_ALL_ROLES === "1" ? ["H", "M", "A", "E"] : ["A", "E"]) {
      const width = widths[id]
      const context = await browser.newContext({ viewport: { width, height: 844 } })
      await context.addCookies([
        { name: "token", value: cookies[id].slice(6), url: origin, httpOnly: true, sameSite: "Strict" },
      ])
      await context.route("**/*", (r) =>
        r
          .request()
          .url()
          .startsWith(origin + "/")
          ? r.continue()
          : r.abort(),
      )
      const page = await context.newPage()
      page.setDefaultTimeout(7000)
      page.on("pageerror", (err) => failures.push(err.message.slice(0, 160)))
      page.on("response", (r) => {
        if (r.status() >= 400) failures.push(r.status() + " " + new URL(r.url()).pathname)
      })
      if (!process.env.QA_MODULES || process.env.QA_MODULES.includes("Settings")) {
        process.env.LOGIN_CAPTCHA = "true"
        try {
          await page.goto(origin + "/")
          const code = page.getByAltText("Six character security code")
          await code.waitFor()
          const old = await code.getAttribute("src")
          await page.getByLabel("Refresh CAPTCHA").click()
          await page.waitForFunction((previous) => {
            const img = document.querySelector('img[alt="Six character security code"]')
            return img && img.naturalWidth > 0 && img.src !== previous
          }, old)
        } finally {
          process.env.LOGIN_CAPTCHA = "false"
        }
      }
      await page.goto(origin + "/dashboard")
      const menu = page.locator('nav[aria-label="Modules"]')
      await menu.waitFor({ state: "attached" })
      if (id === "E") {
        await page.getByLabel("Toggle theme").click()
        await page.getByLabel("Open menu").click()
        await page.getByRole("dialog", { name: "Dashboard navigation" }).waitFor()
        await page.keyboard.press("Shift+Tab")
        assert.equal(await page.evaluate(() => document.activeElement.title), "Logout")
        await page.keyboard.press("Tab")
        assert.equal(
          await page.evaluate(() => document.activeElement.getAttribute("aria-label")),
          "Close sidebar",
        )
        await page.keyboard.press("Escape")
        await page.waitForFunction(() => document.activeElement.id === "open-dashboard-menu")
      }
      const modules = await menu.locator("button[title]").evaluateAll((list) => list.map((b) => b.title))
      const selected = process.env.QA_MODULES
        ? modules.filter((m) => process.env.QA_MODULES.split(",").includes(m))
        : modules
      if (process.env.QA_MODULES) assert.ok(selected.length, "No requested module visible")
      for (const name of selected) {
        if (await page.getByLabel("Open menu").isVisible()) await page.getByLabel("Open menu").click()
        await menu.getByRole("button", { name, exact: true }).click()
        await page.waitForTimeout(350)
        await page.waitForFunction(
          () =>
            !/Loading module|Loading (records|inbox|reports|attendance)|Loading…/i.test(
              document.querySelector("main")?.innerText || "",
            ),
        )
        await page.waitForTimeout(160)
        if (id === "A" && name === "Employees") await require("./accountFlows").browserEmployee(page, origin, backend)
        if (id === "A" && name === "Recruitment") await require("./accountFlows").browserRecruitment(page)
        if (name==="Documents" && ["H","A"].includes(id)){
          await page.getByRole("button",{name:"Archived",exact:true}).click()
          await page.getByLabel("View history for Synthetic document").click()
          const download=page.waitForEvent("download")
          await page.getByRole("button",{name:"Download v1",exact:true}).click()
          const original=await fs.readFile(await (await download).path(),"utf8")
          assert.equal(original,"%PDF-1.4\n%%EOF")
          await page.getByLabel("Close history").click()
        }
        if (name === "Helpdesk") {
          await page.getByLabel("Search tickets and FAQs").fill("Synthetic ticket")
          await page.locator("main").getByRole("button", { name: "Search", exact: true }).click()
          if (id === "M") {
            await page
              .getByText(/0 matching tickets/)
              .first()
              .waitFor()
            assert.equal(
              await page.locator("main article").filter({ hasText: "Synthetic ticket" }).count(),
              0,
            )
          } else
            await page.locator("main article").filter({ hasText: "Synthetic ticket" }).first().waitFor()
          assert.ok(
            !(await page.locator("main").innerText()).includes("Internal only") ||
              ["A", "H"].includes(id),
          )
        }
        if (name === "Rosters") {
          await page.getByLabel("First visible day").fill("2090-02-06")
          await page
            .locator("main")
            .getByText(/QAE · Day/)
            .first()
            .waitFor()
        }
        if (name === "Settings") {
          await page.getByText("Install and integrations", { exact: true }).click()
          if (id === "A") await page.getByText("Provider status", { exact: true }).waitFor()
          else assert.equal(await page.getByText("Provider status", { exact: true }).count(), 0)
        }
        if (name === "Trends") {
          await page.getByLabel("Workforce metric").selectOption("Skill gaps")
          await page.getByText(/Choose an assessment benchmark/).waitFor()
          await page.getByLabel("Assessment benchmark").selectOption("4")
          await page.getByText(/assessed rating below 4/).waitFor()
          assert.equal(await page.locator("main meter").count(), 0)
        }
        if (name === "Expenses") {
          await page.getByRole("searchbox", { name: "Find claim", exact: true }).fill("Hotel")
          await page.locator("main").getByRole("button", { name: "Search", exact: true }).click()
          await page
            .getByRole("status")
            .filter({ hasText: /results|No matching/ })
            .first()
            .waitFor()
        }
        if (name === "Organization") {
          await page.getByRole("button", { name: "Fit chart" }).click()
          const downloaded = page.waitForEvent("download")
          await page.getByText("Export chart (SVG)", { exact: true }).click()
          const svg = await fs.readFile(await (await downloaded).path(), "utf8")
          assert.match(svg, /Synthetic Employee/)
          assert.doesNotMatch(svg, /example.invalid|<image|<script/)
        }
        if (name === "Reports" && id === "A") {
          await page.locator('select[name="metric"]').selectOption("Engagement")
          await page.locator('input[name="from"]').fill("2020-01-01")
          await page.locator('input[name="to"]').fill("2090-12-31")
          await page.getByRole("button", { name: "Run report" }).click()
          await page
            .getByText(/Closed surveys by publication date/)
            .first()
            .waitFor()
          const download = page.waitForEvent("download")
          await page.getByRole("button", { name: "Excel XLSX" }).click()
          const file = await fs.readFile(await (await download).path())
          const sheet = require("../frontend/node_modules/fflate").unzipSync(file)[
            "xl/worksheets/sheet1.xml"
          ]
          assert.match(Buffer.from(sheet).toString(), /Pulse/)
        }
        if (
          await page
            .locator("main")
            .getByText(/couldn’t open|under development|This page is unavailable|Access denied/i)
            .count()
        )
          failures.push(id + " " + name + " render error")
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 3))
          failures.push(id + " " + name + " overflow")
        if (
          process.env.QA_SCREENSHOTS &&
          ["Dashboard", "Documents", "Calendar", "Helpdesk"].includes(name)
        )
          await page.screenshot({ path: path.join(process.env.QA_SCREENSHOTS, id + name + ".png") })
      }
      console.log("Rendered", id, selected.length, "modules at", width)
      const cache = await page.evaluate(async () => {
        await navigator.serviceWorker.ready
        return (
          await Promise.all(
            (await caches.keys()).map(async (key) =>
              (await (await caches.open(key)).keys()).map((r) => new URL(r.url).pathname),
            ),
          )
        ).flat()
      })
      assert.deepEqual(cache, ["/offline.html"])
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
      await context.setOffline(true)
      await page.goto(origin + "/unavailable")
      await page.getByRole("heading", { name: "You’re offline" }).waitFor()
      assert.doesNotMatch(await page.locator("body").innerText(), /Synthetic|QAE|QAA/)
      await context.setOffline(false)
      await context.close()
    }
  } finally {
    await browser.close()
  }
  assert.deepEqual(failures, [])
}
async function main() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "vn-qa-"))
  Object.assign(process.env, {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString("hex"),
    PASSWORD_MAX_AGE_DAYS: "0",
    ACTIVITY_SIGNING_KEY: randomBytes(32).toString("hex"),
    JWT_SECRET: randomBytes(32).toString("hex"),
    NODE_ENV: "test",
    MAIL_MODE: "preview",
    COOKIE_SAME_SITE: "strict",
    TRUST_PROXY_HOPS: "1",
    SSO_ENABLED: "false",
    HOLIDAY_PUBLISH: "false",
    DIGILOCKER_ENABLED: "false",
    DOCUSIGN_ENABLED: "false",
    ONBOARDING_BANK_ENCRYPTION_KEY: randomBytes(32).toString("hex"),
    MONGO_URI: "",
    CLIENT_URL: "",
    AI_ENABLED: "false",
    LOGIN_CAPTCHA: "false",
    ATTENDANCE_IMPORT: "false",
    NOTIFICATIONS_ENABLED: "false",
    DOCUMENT_STORAGE_PROVIDER: "local",
    ONBOARDING_STORAGE_DIR: dir,
    OFFBOARDING_STORAGE_DIR: dir,
    LEARNING_STORAGE_DIR: dir,
    FINANCE_REVIEWERS: "QAH",
  })
  const replica = await MongoMemoryReplSet.create({ replSet: { count: 1, ip: "127.0.0.1" } })
  let server
  try {
    const url = replica.getUri("vn_synthetic")
    assert.match(url, /^mongodb:\/\/127\.0\.0\.1:\d+\/vn_synthetic\?/)
    if (process.env.QA_PRODUCTION === "1") await require("./production")(replica.getUri("vn_bootstrap"), dir)
    if (process.env.QA_GRIDFS === "1") await require("./gridfs")(url)
    const app = express()
    const dist = process.env.QA_DIST && path.resolve(process.env.QA_DIST)
    server = app.listen(0, "127.0.0.1")
    await once(server, "listening")
    origin = process.env.CLIENT_URL = "http://127.0.0.1:" + server.address().port
    const api = backend("./server")
    if (dist) {
      const assets = await fs.readdir(path.join(dist, "assets"))
      for (const f of assets.filter((x) => x.endsWith(".js")))
        assert.ok(
          !(await fs.readFile(path.join(dist, "assets", f), "utf8")).includes("localhost:5001/api"),
          "Build with VITE_API_URL=/api",
        )
      app.use(express.static(dist))
      app.get(["/dashboard", "/activate", "/forgot-password", "/locker-return", "/verify-certificate/:token"], (req, res) => res.sendFile(path.join(dist, "index.html")))
    }
    // Model two clients behind a single trusted proxy. Keep all real route limits intact.
    let clientIp = "192.0.2.1"
    app.use((req, res, next) => {
      req.headers["x-forwarded-for"] = clientIp
      next()
    })
    app.use(api)
    assert.equal((await fetch(origin + "/health")).status, 200)
    assert.equal((await fetch(origin + "/ready")).status, 503)
    await mongoose.connect(url)
    assert.equal((await fetch(origin + "/ready")).status, 200)
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
    await seed()
    if (process.env.QA_VOLUME === "1") await require("./volume")(backend("./models/User"), request)
    await exercise()
    if (dist) {
      clientIp = "192.0.2.2"
      await browserChecks()
    }
  } finally {
    server?.closeAllConnections()
    server?.close()
    await backend("./middleware/activity").flushActivity()
    await mongoose.disconnect()
    await replica.stop()
    await fs.rm(dir, { recursive: true, force: true })
  }
}
main().catch((error) => {
  // Avoid dumping request bodies, Playwright form values or private links.
  console.error(String(error.stack || error.name)
    .replace(/\b[0-9a-f]{32,}\b/gi, "[redacted]")
    .replace(/\b\d{6}\b/g, "[redacted]")
    .replace(/(fill\()[^)]*/g, "$1[redacted]"))
  process.exitCode = 1
})
