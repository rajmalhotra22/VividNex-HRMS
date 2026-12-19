const test = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs/promises")
const os = require("node:os")
const path = require("node:path")

test("document library reuses private storage and removes partial uploads on validation failure", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "vividnex-documents-"))
  const previous = process.env.ONBOARDING_STORAGE_DIR
  process.env.ONBOARDING_STORAGE_DIR = directory
  const storagePath = require.resolve("../services/onboardingStorage")
  const documentStoragePath = require.resolve("../services/documentStorage")
  delete require.cache[storagePath]
  delete require.cache[documentStoragePath]
  const storage = require("../services/documentStorage")
  const provider = storage.getDocumentStorageProvider()
  try {
    const pdf = {
      originalname: "synthetic.pdf",
      mimetype: "application/pdf",
      size: 23,
      buffer: Buffer.from("%PDF-1.7\nsynthetic file")
    }
    const [saved] = await storage.saveDocumentFiles([pdf])
    const filePath = provider.resolve(saved.key)
    assert.ok(filePath)
    assert.equal((await fs.stat(filePath)).mode & 0o777, 0o600)
    assert.equal((await fs.readFile(filePath)).toString(), pdf.buffer.toString())

    await assert.rejects(storage.saveDocumentFiles([
      pdf,
      { ...pdf, originalname: "invalid.pdf", buffer: Buffer.from("not pdf") }
    ]), /does not match/)
    assert.deepEqual((await fs.readdir(directory)).sort(), [saved.key])
    assert.throws(() => storage.registerDocumentStorageProvider("invalid/name", {}), /provider/)
    await provider.remove(saved.key)
    assert.deepEqual(await fs.readdir(directory), [])
  } finally {
    if (previous === undefined) delete process.env.ONBOARDING_STORAGE_DIR
    else process.env.ONBOARDING_STORAGE_DIR = previous
    delete require.cache[storagePath]
    delete require.cache[documentStoragePath]
    await fs.rm(directory, { recursive: true, force: true })
  }
})

test("private cloud library validates keys, MIME and round trips via mock storage",async()=>{
  const {create} = require("../services/blobStorage")
  const files = new Map()
  const provider = create("https://example.blob.core.windows.net/library?sr=c&sig=fixture",async(url,options)=>{
    const key=url.pathname
    assert.equal(options.redirect,"error")
    if(options.method==="PUT"){
      assert.equal(options.headers["If-None-Match"],"*")
      files.set(key,options.body)
    } else if(options.method==="DELETE") files.delete(key)
    else return new Response(files.get(key),{headers:{"content-length":String(files.get(key).length)}})
    return new Response(null,{status:201})
  })
  const file = {originalname:"private.pdf",mimetype:"application/pdf",buffer:Buffer.from("%PDF-1.7")}
  const saved = await provider.save(file)
  assert.deepEqual(await provider.read(saved.key),file.buffer)
  assert.doesNotMatch(JSON.stringify(saved),/sig=|fixture/)
  await assert.rejects(provider.read("../private"))
  await assert.rejects(provider.save({...file,buffer:Buffer.from("invalid")}))
  await provider.remove(saved.key)
  assert.equal(files.size,0)
})
test("clock adapter maps only paired CSV fields",async()=>{
 const {parseClock} = await import("../../frontend/src/utils/timeClock.js")
 const header = "employeeId,eventId,date,start,end,minutes"
 assert.equal(parseClock(header+"\r\nQAE,a,2026-01-01,22:00,06:00,30",true)[0].end,"06:00")
 assert.throws(()=>parseClock(header+",fingerprint",true))
})
