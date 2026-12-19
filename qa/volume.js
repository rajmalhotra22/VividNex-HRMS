const assert = require("node:assert/strict")
// Called only after the disposable replica set passed the connection guard.
module.exports = async function volume(User, request) {
  const { workbook } = await import("../frontend/src/utils/workbook.js")
  const { unzipSync } = require("../frontend/node_modules/fflate")
  const baseline = await request("A", "employees/stats")
  let previous = 0
  const ids = []
  try {
    for (const count of [100, 1000, 5000]) {
      const records = Array.from({ length: count - previous }, (_, i) => {
        const key = "VOL" + String(i + previous).padStart(5, "0")
        return {
          name: "Volume " + key,
          employeeId: key,
          email: key + "@example.invalid",
          department: "Volume " + (i % 10),
          joiningDate: new Date("2018-03-15"),
          isActive: true,
          accountActivated: true,
          role: "Employee",
          createdAt: new Date(),
        }
      })
      const result = await User.collection.insertMany(records)
      ids.push(...Object.values(result.insertedIds))
      previous = count
      const start = performance.now()
      const query = "employees?search=VOL&limit=10&page="
      const first = await request("A", query + 1)
      const last = await request("A", query + count / 10)
      assert.equal(first.total, count)
      assert.equal(last.employees.length, 10)
      assert.equal(new Set([...first.employees, ...last.employees].map((e) => e.employeeId)).size, 20)
      assert.equal((await request("A", "employees?department=Volume%200")).total, count / 10)
      assert.equal((await request("M", query + 1)).total, 0)
      const directory = performance.now()
      const stats = await request("A", "employees/stats")
      assert.equal(stats.totalEmployees, baseline.totalEmployees + count)
      const dashboard = performance.now()
      const options = { metric: "Hiring", from: "2018-01-01", to: "2018-12-31", group: "Department" }
      const report = await request("H", "reports", options)
      assert.equal(report.rows.length, 10)
      assert.ok(report.rows.every((row) => row.total === count / 10 && row.people === row.total))
      assert.deepEqual((await request("M", "reports", options)).rows, [])
      const end = performance.now()
      const sheet = workbook([["Department", "Total"], ...report.rows.map((r) => [r.group, r.total])])
      const xml = Buffer.from(unzipSync(sheet)["xl/worksheets/sheet1.xml"]).toString()
      assert.equal(
        [...xml.matchAll(/<v>([0-9]+)<\/v>/g)].reduce((n, m) => n + Number(m[1]), 0),
        count,
      )
      console.log(
        "PASS volume",
        count,
        "directory 4 requests / stats / reports 2 requests ms",
        [directory - start, dashboard - directory, end - dashboard].map(Math.round),
      )
    }
  } finally {
    await User.collection.deleteMany({ _id: { $in: ids } })
  }
}
