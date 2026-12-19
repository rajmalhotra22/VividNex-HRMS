const crypto = require("crypto")
const User = require("../models/User")
const Counter = require("../models/Counter")

async function generateEmployeeId(session) {
  let employeeId
  do {
    let counterQuery = Counter.findOneAndUpdate(
      { _id: "employeeId" },
      { $inc: { sequence: 1 } },
      { returnDocument: "after", upsert: true }
    )
    if (session) counterQuery = counterQuery.session(session)
    const counter = await counterQuery
    employeeId = `VN${String(counter.sequence).padStart(3, "0")}`
    let existsQuery = User.exists({ employeeId })
    if (session) existsQuery = existsQuery.session(session)
    if (!await existsQuery) break
  } while (true)
  return employeeId
}

async function createEmployeeAccount(details, session) {
  const employeeId = await generateEmployeeId(session)
  const activationToken = crypto.randomBytes(32).toString("hex")
  const hashedToken = crypto.createHash("sha256").update(activationToken).digest("hex")
  const temporaryPassword = crypto.randomBytes(24).toString("hex")

  const employeeDetails = {
    employeeId,
    name: details.name,
    email: details.email,
    phone: details.phone || "",
    department: details.department,
    designation: details.designation,
    gender: details.gender || "",
    dateOfBirth: details.dateOfBirth || null,
    joiningDate: details.joiningDate || new Date(),
    employmentType: details.employmentType || "Full Time",
    salary: Number(details.salary || 0),
    address: details.address || "",
    emergencyContact: details.emergencyContact || "",
    role: "Employee",
    password: temporaryPassword,
    isActive: false,
    accountActivated: false,
    activationToken: hashedToken,
    activationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000)
  }
  const employees = session
    ? await User.create([employeeDetails], { session })
    : [await User.create(employeeDetails)]
  const employee = employees[0]

  return {
    employee,
    activationLink: `${process.env.CLIENT_URL || "http://localhost:5173"}/activate#${activationToken}`
  }
}

module.exports = {
  generateEmployeeId,
  createEmployeeAccount
}
