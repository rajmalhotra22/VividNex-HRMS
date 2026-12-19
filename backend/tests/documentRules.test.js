const test = require("node:test")
const assert = require("node:assert/strict")
const {
  buildDocumentAccessFilter,
  canReadDocument,
  canUploadDocument,
  isSensitiveCategory,
  validateDocumentMetadata,
  validateRetentionDays
} = require("../utils/documentRules")

test("document access respects ownership, explicit sharing, department scope and sensitive categories", () => {
  const employee = { _id: "employee-1", role: "Employee", department: "Engineering" }
  assert.equal(canReadDocument(employee, { employee: "employee-1", category: "Salary Slip" }), true)
  assert.equal(canReadDocument(employee, { employee: "employee-2", category: "Salary Slip", visibility: "Company" }), false)
  assert.equal(canReadDocument(employee, { category: "Other", visibility: "Department", department: "Engineering" }), true)
  assert.equal(canReadDocument(employee, { employee: "employee-2", category: "Other", visibility: "Department", department: "Engineering" }), false)
  assert.equal(canReadDocument(employee, { employee: "employee-2", category: "Contract", visibility: "Department", department: "Engineering" }), false)
  assert.equal(canReadDocument(employee, { employee: "employee-2", category: "Other", visibility: "Shared", sharedWith: ["employee-1"] }), true)
  assert.equal(canReadDocument({ _id: "hr-1", role: "HR" }, { category: "Salary Slip" }), true)
})

test("document access queries are role scoped and never expose sensitive shared categories", () => {
  const filter = buildDocumentAccessFilter({ _id: "employee-1", role: "Employee", department: "Engineering" })
  assert.equal(filter.$or[0].employee, "employee-1")
  assert.equal(filter.$or[1].sharedWith, "employee-1")
  assert.deepEqual(filter.$or[2].category.$nin.sort(), ["Contract", "Joining Letter", "Offer Letter", "Relieving Letter", "Salary Slip"].sort())
  assert.equal(buildDocumentAccessFilter({ _id: "hr-1", role: "HR" }).$or, undefined)
})

test("upload validation keeps employee documents private and limits managerial sharing", () => {
  assert.deepEqual(canUploadDocument({
    _id: "employee-1",
    role: "Employee"
  }, {
    employeeId: "employee-1",
    category: "Education",
    visibility: "Private"
  }), { valid: true })
  assert.equal(canUploadDocument({
    _id: "employee-1",
    role: "Employee"
  }, {
    employeeId: "employee-2",
    category: "Education",
    visibility: "Private"
  }).valid, false)
  assert.equal(canUploadDocument({
    _id: "manager-1",
    role: "Manager"
  }, {
    category: "Other",
    visibility: "Company"
  }).valid, false)
  assert.equal(canUploadDocument({
    _id: "hr-1",
    role: "HR"
  }, {
    employeeId: "employee-1",
    category: "Education",
    visibility: "Department"
  }).valid, false)
  assert.equal(isSensitiveCategory("Salary Slip"), true)
})

test("document metadata and retention settings reject invalid values", () => {
  assert.equal(validateDocumentMetadata({ title: "Passport", tags: ["Identity"] }).value.folder, "General")
  assert.ok(validateDocumentMetadata({ title: "x".repeat(181) }).error)
  assert.ok(validateDocumentMetadata({ title: "Passport", expiryDate: "not-a-date" }).error)
  assert.equal(validateRetentionDays(365), true)
  assert.equal(validateRetentionDays(0), false)
  assert.equal(validateRetentionDays(1.5), false)
})

test("stale or sensitive sharing cannot grant list or detail access", () => {
  const user = { _id: "reader", role: "Manager", department: "Sales" }
  const sharedWith = [user._id]
  assert.equal(canReadDocument(user, { visibility: "Private", sharedWith }), false)
  assert.equal(canReadDocument(user, { visibility: "Shared", category: "Contract", sharedWith }), false)
  assert.ok(buildDocumentAccessFilter(user).$or[1].category.$nin.includes("Contract"))
})

test("employee edits to verified expiry require fresh verification", async t => {
  const Model = require("../models/ManagedDocument")
  const { updateDocument } = require("../controllers/documentController")
  const id = new (require("mongoose").Types.ObjectId)()
  const doc = Model.hydrate({ _id: id, title: "License", employee: id, visibility: "Private", verificationStatus: "Verified" })
  t.mock.method(Model, "findById", () => ({ populate: () => ({ populate: async () => doc }) }))
  t.mock.method(doc, "save", async () => doc)
  const req = { user: { role: "Employee", _id: id }, params: { id }, body: { expiryDate: "2032-02-01" } }
  await updateDocument(req, { status() { return this }, json(data) { assert.equal(data.document.verificationStatus, "Pending Verification") } })
  assert.equal(doc.verificationStatus, "Pending Verification")
})

test("document hold and release require Admin, active records and bounded audit entries", async t => {
  const mongoose = require("mongoose")
  const Model = require("../models/ManagedDocument")
  const { holdDocument } = require("../controllers/documentController")
  const id = new mongoose.Types.ObjectId()
  let update
  t.mock.method(Model, "updateOne", async (filter, operation) => {
    update = { filter, operation }
    return { modifiedCount: 1 }
  })
  const req = { user: { role: "Admin", _id: new mongoose.Types.ObjectId() }, params: { id: String(id) }, body: { held: true, reference: "QA-review" } }
  const res = { sendStatus(status) { this.statusCode = status }, status(status) { this.statusCode = status; return this }, json() { return this } }
  await holdDocument(req, res)
  assert.equal(res.statusCode, 204)
  assert.equal(update.filter.legalHold.$ne, true)
  assert.equal(update.operation.$push.holdHistory.$slice, -200)
})

test("document history hides storage keys and includes only authorized HR context", async t => {
  const mongoose = require("mongoose")
  const Model = require("../models/ManagedDocument")
  const { getDocumentHistory } = require("../controllers/documentController")
  const id = new mongoose.Types.ObjectId()
  const doc = Model.hydrate({
    _id: id,
    title: "Synthetic",
    employee: new mongoose.Types.ObjectId(),
    uploadedBy: new mongoose.Types.ObjectId(),
    category: "Education",
    visibility: "Private",
    verificationStatus: "Pending Verification",
    versions: [{ version: 1, storageKey: "private-secret-key", originalName: "original.pdf", mimeType: "application/pdf", size: 10, uploadedBy: new mongoose.Types.ObjectId() }],
    holdHistory: [],
    accessHistory: [],
    verificationHistory: []
  })
  const chain = {
    populate() { return this },
    then(resolve) { resolve(doc); return Promise.resolve(doc) }
  }
  t.mock.method(Model, "findById", () => chain)
  const req = { user: { role: "HR", _id: new mongoose.Types.ObjectId() }, params: { id: String(id) } }
  let payload
  const res = {
    status(status) { this.statusCode = status; return this },
    json(data) { payload = data; return this }
  }
  await getDocumentHistory(req, res)
  assert.equal(res.statusCode, 200)
  assert.equal(String(payload.document._id), String(id))
  assert.equal(payload.versions.length, 1)
  assert.equal("storageKey" in payload.versions[0], false)
})
