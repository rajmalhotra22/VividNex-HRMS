const test = require("node:test")
const assert = require("node:assert/strict")
const { match, answer } = require("../services/assistant")
test("FAQ routing and owned payroll lookup", async (t) => {
  assert.equal(match("Meri chutti balance"), "leave")
  assert.equal(match("run arbitrary command"), "help")
  const Payroll = require("../models/Payroll")
  t.mock.method(Payroll, "find", (filter) => {
    assert.deepEqual(filter, { employee: "own" })
    return {
      select() {
        return this
      },
      sort() {
        return this
      },
      limit() {
        return this
      },
      lean: async () => [{ month: "2020-01", status: "Paid", netSalary: 999 }],
    }
  })
  assert.equal(await answer({ _id: "own" }, "other employee payroll", "payroll"), "2020-01 · Paid")
})
test("policy list handles active policy without assigned onboarding snapshot", async (t) => {
  t.mock.method(require("../models/CompanyPolicy"), "find", () => ({
    sort: async () => [
      { active: true, currentVersion: 1, mandatoryForOnboarding: true, versions: [{ version: 1 }] },
    ],
  }))
  let response
  await require("../controllers/onboardingPeopleController").getPolicies(
    { user: { role: "HR" } },
    {
      json(value) {
        response = value
      },
    },
  )
  assert.equal(response.policies[0].assignedForOnboarding, true)
})
