// Run only on a disposable loopback replica set, before loading any account data.
const assert = require("node:assert/strict")
const mongoose = require("../backend/node_modules/mongoose")

module.exports = async function verifyStorage(uri) {
  assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+\/vn_synthetic\?/)
  const docs = require("../backend/services/documentStorage")
  const onboarding = require("../backend/services/onboardingStorage")
  const exits = require("../backend/services/offboardingStorage")
  const learning = require("../backend/services/learningStorage")
  const data = Buffer.concat([Buffer.from("%PDF-1.7"), Buffer.alloc(600000, 42)])
  const file = { originalname: "fixture.pdf", size: data.length, buffer: data, mimetype: "application/pdf" }
  await mongoose.connect(uri)
  const local = await onboarding.saveOnboardingFile(file)
  process.env.DOCUMENT_STORAGE_PROVIDER = "gridfs"
  const [library] = await docs.saveDocumentFiles([file])
  const exit = await exits.saveExitFile(file)
  const lesson = await learning.saveLearningFile(file)
  assert.match(library.key, /^grid-documents-/)
  assert.match(exit.storedName, /^grid-exits-/)
  assert.match(lesson.key, /^grid-learning-/)
  await assert.rejects(docs.saveDocumentFiles([file, { ...file, buffer: Buffer.from("invalid") }]))
  await mongoose.disconnect()
  await mongoose.connect(uri)
  const count = (name) => mongoose.connection.db.collection("hrmsPrivate." + name).countDocuments()
  assert.equal(await count("files"), 3)
  assert.deepEqual(await onboarding.readOnboardingFile(local.key), data)
  await assert.rejects(learning.readLearningFile(exit.storedName))
  await assert.rejects(onboarding.readOnboardingFile("../" + library.key))
  process.env.DOCUMENT_STORAGE_PROVIDER = "local"
  assert.deepEqual(await docs.getLibraryProvider(library.key).read(library.key), data)
  assert.deepEqual(await exits.readExitFile(exit.storedName), data)
  assert.deepEqual(await learning.readLearningFile(lesson.key), data)
  await onboarding.removeOnboardingFile(library.key)
  await onboarding.removeOnboardingFile(local.key)
  await exits.removeExitFile(exit.storedName)
  await learning.removeLearningFile(lesson.key)
  assert.equal(await count("files"), 0)
  assert.equal(await count("chunks"), 0)
  await mongoose.disconnect()
  process.env.DOCUMENT_STORAGE_PROVIDER = "gridfs"
  console.log("PASS private GridFS multi-chunk files, reconnect, legacy reads, isolation and cleanup")
}
