const test = require("node:test")
const assert = require("node:assert/strict")
const { allowed, summarize } = require("../services/reporting")
test("manager metrics exclude pay and candidate information", () => {
  for (const name of ["Payroll", "Compensation", "Recruitment"])
    assert.equal(allowed("Manager").includes(name), false)
  assert.deepEqual(allowed("Employee"), [])
})
test("privacy threshold counts distinct people, not repeated activity", () => {
  const rows = [1, 1, 2, 3, 4].map((employee) => ({ employee, date: "2026-01-01", minutes: 2 }))
  const summary = () => summarize(rows, "employee", "Month", "date", "minutes")
  assert.deepEqual(summary(), [])
  rows.push({ ...rows[0], employee: 5 })
  assert.deepEqual(summary(), [{ group: "2026-01", people: 5, records: 6, total: 12, average: 2 }])
})

test("streamed export escapes formulas and quotes",()=>{
 const {line}=require("../services/listExport")
 assert.equal(line([' =1','a"b',15]),'"\' =1","a""b","15"\r\n')
})
