const User = require("../models/User")
const { createEmployeeAccount } = require("../services/employeeProvisioning")

// Employee validation

const validateEmployee = (body = {}) => {

  if (
    typeof body.name !== "string" ||
    !body.name.trim()
  ) {
    return "Employee name is required"
  }

  if (
    typeof body.email !== "string" ||
    body.email.trim().length > 254 ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(
      body.email.trim()
    )
  ) {
    return "Enter a valid email address"
  }

  if (
    typeof body.department !== "string" ||
    !body.department.trim()
  ) {
    return "Department is required"
  }

  if (
    typeof body.designation !== "string" ||
    !body.designation.trim()
  ) {
    return "Designation is required"
  }

  if (
    body.phone &&
    !/^[0-9]{10}$/.test(body.phone)
  ) {
    return "Enter a valid 10-digit phone number"
  }

  if (
    body.salary !== undefined &&
    (!Number.isFinite(Number(body.salary)) ||
      Number(body.salary) < 0)
  ) {
    return "Enter a valid salary"
  }

  return null
}

// Add Employee

const addEmployee = async (req, res) => {

  try {

    const validationError = validateEmployee(req.body)

    if (validationError) {
      return res.status(400).json({
        message: validationError
      })
    }

    const {
      name,
      email,
      phone,
      department,
      designation,
      gender,
      dateOfBirth,
      joiningDate,
      employmentType,
      salary,
      address,
      emergencyContact
    } = req.body

    const existingUser = await User.findOne({
      email: email.trim().toLowerCase()
    })

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      })
    }

    const { employee, activationLink } = await createEmployeeAccount({
      name,
      email,
      phone,
      department,
      designation,
      gender: gender || "",
      dateOfBirth: dateOfBirth || null,
      joiningDate: joiningDate || new Date(),
      employmentType: employmentType || "Full Time",
      salary: Number(salary || 0),
      address,
      emergencyContact
    })

    // The account is already durable, even if delivery fails.
    let emailSent = false
    try {
      emailSent = (await require("../services/mailPreview").activation(activationLink)) === true
    } catch {
      console.error("Employee activation email unavailable")
    }
    res.set("Cache-Control", "no-store").status(201).json({
      success: true,
      message: emailSent
        ? "Employee added successfully. Activation email sent."
        : "Employee added successfully, but email delivery was not confirmed.",
      emailSent,
      employee: {
        id: employee._id,
        employeeId: employee.employeeId,
        name: employee.name,
        email: employee.email
      },
      activationLink
    })

  } catch (error) {

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Employee already exists"
      })
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Invalid employee details"
      })
    }

    res.status(500).json({
      message: "Failed to add employee"
    })
  }
}

// Get Employees

const getEmployees = async (req, res) => {

  try {

    const page = Math.max(
      1,
      parseInt(req.query.page) || 1
    )

    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit) || 10)
    )

    const search = String(
      req.query.search || ""
    ).trim().slice(0, 100)

    const department = String(
      req.query.department || ""
    )

    const status = String(
      req.query.status || ""
    )

    const filter = {
      isDeleted: { $ne: true }
    }

    if (search) {

      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      )

      filter.$or = [
        {
          name: {
            $regex: escapedSearch,
            $options: "i"
          }
        },
        {
          employeeId: {
            $regex: escapedSearch,
            $options: "i"
          }
        },
        {
          email: {
            $regex: escapedSearch,
            $options: "i"
          }
        }
      ]
    }

    if (department && department !== "All") {
      filter.department = department
    }

    if (req.user.role === "Manager") {
      if (!req.user.department || req.user.department === "Unassigned") filter._id = req.user._id
      else filter.department = req.user.department
    }

    if (status === "Active") {
      filter.isActive = true
    }

    if (status === "Inactive") {
      filter.isActive = false
      filter.accountActivated = { $ne: false }
    }

    if (status === "Pending") {
      filter.accountActivated = false
    }

    const allowedSortFields = [
      "name",
      "employeeId",
      "department",
      "joiningDate",
      "createdAt"
    ]

    const sortField = allowedSortFields.includes(
      req.query.sort
    )
      ? req.query.sort
      : "createdAt"

    const sortOrder =
      req.query.order === "asc" ? 1 : -1

    const [total, employees] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
      .select(
        "employeeId name email department designation role profilePhoto isActive accountActivated joiningDate employmentType"
      )
      .sort({
        [sortField]: sortOrder,
        _id: 1
      })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
    ])

    res.status(200).json({
      success: true,
      employees,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    })

  } catch (error) {

    res.status(500).json({
      message: "Failed to fetch employees"
    })
  }
}

// Get Single Employee

const getEmployeeById = async (req, res) => {

  try {

    const filter = {
      _id: req.params.id,
      isDeleted: { $ne: true }
    }

    if (req.user.role === "HR") {
      filter.role = { $ne: "Admin" }
    }

    const employee = await User.findOne(filter)
      .select(
        "employeeId name email phone department designation gender dateOfBirth joiningDate employmentType address emergencyContact profilePhoto isActive role accountActivated +salary"
      )

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found"
      })
    }

    res.status(200).json({
      success: true,
      employee
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to fetch employee details"
    })
  }
}

// Update Employee

const updateEmployee = async (req, res) => {

  try {

    const validationError = validateEmployee(req.body)

    if (validationError) {
      return res.status(400).json({
        message: validationError
      })
    }

    const filter = {
      _id: req.params.id,
      isDeleted: { $ne: true }
    }

    if (req.user.role === "HR") {
      filter.role = "Employee"
    }

    const allowedFields = [
      "name",
      "email",
      "phone",
      "department",
      "designation",
      "gender",
      "dateOfBirth",
      "joiningDate",
      "employmentType",
      "salary",
      "address",
      "emergencyContact"
    ]

    const updates = {}

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field]
      }
    }

    if (updates.dateOfBirth === "") {
      updates.dateOfBirth = null
    }

    // Old mailbox links must stop working as soon as the address changes.
    const current = await User.findOne(filter).select("email accountActivated").lean()
    if (!current) return res.status(404).json({ message: "Employee not found or access denied" })
    const emailChanged = current.email !== updates.email.trim().toLowerCase()
    const change = { $set: updates }
    if (emailChanged) {
      change.$unset = {
        resetPasswordToken: 1, resetPasswordExpires: 1,
        activationToken: 1, activationExpires: 1, activationOtpHash: 1,
        activationOtpExpires: 1, activationOtpAttempts: 1, activationOtpSentAt: 1
      }
    }
    const employee = await User.findOneAndUpdate(
      { ...filter, email: current.email },
      change,
      {
        returnDocument: "after",
        runValidators: true
      }
    ).select("employeeId name email department designation")

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found or access denied"
      })
    }

    res.status(200).json({
      success: true,
      message: emailChanged && current.accountActivated === false
        ? "Employee updated. Regenerate the activation link for the new email address."
        : "Employee updated successfully",
      employee
    })

  } catch (error) {

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email already registered"
      })
    }

    res.status(400).json({
      message: "Unable to update employee"
    })
  }
}

// Delete Employee

const deleteEmployee = async (req, res) => {

  try {

    if (
      req.user._id.toString() === req.params.id
    ) {
      return res.status(400).json({
        message: "You cannot delete your own account"
      })
    }

    const employee = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        isDeleted: { $ne: true },
        role: { $ne: "Admin" }
      },
      {
        $set: {
          isDeleted: true,
          isActive: false,
          sessionId: null,
          activationToken: null,
          activationExpires: null,
          resetPasswordToken: null,
          resetPasswordExpires: null
        }
      }
    )

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found or protected account"
      })
    }

    res.status(200).json({
      success: true,
      message: "Employee removed successfully"
    })

  } catch (error) {

    res.status(400).json({
      message: "Failed to remove employee"
    })
  }
}

// Dashboard Employee Statistics

const getEmployeeStats = async (req, res) => {

  try {

    const filter = {
      isDeleted: { $ne: true }
    }

    // Count all dashboard categories in one scan with a consistent snapshot.
    const groups = await User.aggregate([
      { $match: filter },
      { $group: {
        _id: "$department",
        value: { $sum: 1 },
        active: { $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $eq: ["$accountActivated", false] }, 1, 0] } }
      } },
      { $sort: { value: -1, _id: 1 } }
    ])
    const sum = field => groups.reduce((total, group) => total + group[field], 0)
    const totalEmployees = sum("value")
    const activeEmployees = sum("active")
    const pendingEmployees = sum("pending")
    const departments = groups.filter(group => group._id && group._id !== "Unassigned")
      .map(({ _id, value }) => ({ _id, value }))

    res.status(200).json({
      success: true,
      totalEmployees,
      activeEmployees,
      pendingEmployees,
      totalDepartments: departments.length,
      departments
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to fetch statistics"
    })
  }
}

module.exports = {
  addEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  getEmployeeStats
}