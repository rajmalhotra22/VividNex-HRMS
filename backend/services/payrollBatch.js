const { connection } = require("mongoose")
const { today, requireValue, text } = require("./workspace")
const { getIndiaDate } = require("../utils/attendanceTime")
const User = require("../models/User")
const Payroll = require("../models/Payroll")
const { SalaryTemplate } = require("../models/Policies")
const calculate = require("../utils/salaryCalculator")
async function prepare(req, res) {
  const { month, employeeIds, template, version } = req.body
  requireValue(
    typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month <= today().slice(0, 7),
    "Choose a current or prior month",
  )
  requireValue(
    Array.isArray(employeeIds) && employeeIds.length > 0 && employeeIds.length <= 100,
    "Select 1 to 100 people",
  )
  const codes = employeeIds.map((id) => text(id, 60).toUpperCase())
  requireValue(new Set(codes).size === codes.length, "Duplicate employee codes")
  const result = await connection.transaction(async (session) => {
    const source = await SalaryTemplate.findOne({ _id: template, updatedAt: new Date(version) }).session(
      session,
    )
    requireValue(source, "Refresh the salary template", 409)
    const salary = calculate(source.amounts)
    const people = await User.find({
      employeeId: { $in: codes },
      isActive: true,
      isDeleted: { $ne: true },
    })
      .select("name employeeId department designation role joiningDate")
      .session(session)
    requireValue(
      people.length === codes.length &&
        people.every((p) => !p.joiningDate || getIndiaDate(p.joiningDate).slice(0, 7) <= month),
      "Check active employees and joining dates",
    )
    requireValue(
      !(await Payroll.exists({ employee: { $in: people.map((p) => p._id) }, month }).session(session)),
      "A selected employee already has payroll in this month",
      409,
    )
    const rows = people.map((p) => ({
      employee: p._id,
      employeeId: p.employeeId,
      employeeName: p.name,
      department: p.department,
      designation: p.designation || p.role,
      month,
      ...salary,
      reviewRequired: true,
      generatedBy: req.user._id,
      auditLog: [
        {
          action: "Batch prepared · " + source.name,
          performedBy: req.user._id,
          netSalary: salary.netSalary,
        },
      ],
    }))
    await Payroll.insertMany(rows, { session, ordered: true })
    return rows.length
  })
  res.status(201).json({ prepared: result })
}
module.exports = { prepare }
