const Department = require("../models/Department")
const User = require("../models/User")
const { canAccessEmployee, isManagement, isValidId } = require("../utils/performanceRules")

const employeeFields = "name employeeId department designation profilePhoto role"

function actorId(user) {
  return user._id || user.id
}

async function findEmployee(id) {
  if (!isValidId(String(id || ""))) return null
  return User.findOne({
    _id: id,
    isActive: true,
    isDeleted: { $ne: true }
  }).select(employeeFields)
}

async function isDepartmentHead(user, employee) {
  if (user.role !== "Manager" || !employee?.department ||
      user.department !== employee.department) return false
  return Boolean(await Department.exists({
    name: employee.department,
    head: actorId(user)
  }))
}

async function canAccessTarget(user, employee) {
  if (!employee) return false
  return canAccessEmployee(
    user,
    employee,
    await isDepartmentHead(user, employee)
  )
}

async function getVisibleEmployeeIds(user) {
  if (isManagement(user)) {
    return User.find({
      isActive: true,
      isDeleted: { $ne: true }
    }).distinct("_id")
  }
  if (user.role === "Employee") return [actorId(user)]
  if (user.role === "Manager") {
    const departments = await Department.find({
      head: actorId(user)
    }).distinct("name")
    if (!departments.length) return []
    return User.find({
      department: { $in: departments },
      isActive: true,
      isDeleted: { $ne: true }
    }).distinct("_id")
  }
  return []
}

module.exports = {
  actorId,
  findEmployee,
  isDepartmentHead,
  canAccessTarget,
  getVisibleEmployeeIds
}
