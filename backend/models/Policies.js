const { define, ref } = require("../services/workspace")
const LeavePolicy = define("AnnualLeavePolicy", {
  year: { type: Number, unique: true },
  limits: Object,
  updatedBy: ref,
})
const SalaryTemplate = define("SalaryTemplate", {
  name: { type: String, unique: true },
  amounts: Object,
  createdBy: ref,
})
module.exports = { LeavePolicy, SalaryTemplate }
