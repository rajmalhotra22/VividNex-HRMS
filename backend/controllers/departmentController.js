const Department = require("../models/Department")
const User = require("../models/User")
const mongoose = require("mongoose")

// Add Department

const addDepartment = async (req, res) => {

  try {

    const { name, description } = req.body

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 80 ||
      name.trim().toLowerCase() === "unassigned"
    ) {

      return res.status(400).json({
        message: "Enter a valid department name"
      })

    }

    const existing = await Department.findOne({
      name: name.trim()
    }).collation({
      locale: "en",
      strength: 2
    })

    if (existing) {

      return res.status(409).json({
        message: "Department already exists"
      })

    }

    const department = await Department.create({
      name: name.trim(),
      description: description || "",
      createdBy: req.user._id
    })

    res.status(201).json({
      success: true,
      message: "Department created successfully",
      department
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to create department"
    })

  }
}

// Get Departments

const getDepartments = async (req, res) => {

  try {

    const departments = await Department.find(req.user.role === "Manager" ? { name: req.user.department || "Unassigned" } : {})
      .populate(
        "head",
        "name employeeId department isActive isDeleted"
      )
      .sort({ name: 1 })
      .lean()

    const counts = await User.aggregate([
      {
        $match: {
          isDeleted: { $ne: true }
        }
      },
      {
        $group: {
          _id: "$department",
          count: { $sum: 1 }
        }
      }
    ])

    const countMap = new Map(
      counts.map((item) => [
        item._id,
        item.count
      ])
    )

    const result = departments.map((department) => {

      const head = department.head

      const validHead =
        head &&
        head.isActive &&
        !head.isDeleted &&
        head.department === department.name

      return {
        ...department,
        head: validHead ? head : null,
        employeeCount:
          countMap.get(department.name) || 0
      }

    })

    res.status(200).json({
      success: true,
      departments: result,
      total: result.length
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to fetch departments"
    })

  }
}

// Update Department

const updateDepartment = async (req, res) => {

  const session = await mongoose.startSession()

  try {

    const { name, description, head } = req.body

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 80 ||
      name.trim().toLowerCase() === "unassigned"
    ) {

      return res.status(400).json({
        message: "Invalid department name"
      })

    }

    await session.withTransaction(async () => {

      const department = await Department
        .findById(req.params.id)
        .session(session)

      if (!department) {
        throw new Error("Department not found")
      }

      const oldName = department.name

      const duplicate = await Department.findOne({
        name: name.trim(),
        _id: { $ne: department._id }
      })
        .collation({ locale: "en", strength: 2 })
        .session(session)

      if (duplicate) {
        throw new Error("Department already exists")
      }

      if (head) {

        const validHead = await User.findOne({
          _id: head,
          department: oldName,
          isActive: true,
          isDeleted: { $ne: true }
        }).session(session)

        if (!validHead) {
          throw new Error("Invalid department head")
        }

      }

      department.name = name.trim()

      department.description = description || ""

      department.head = head || null

      await department.save({ session })

      if (oldName !== department.name) {

        await User.updateMany(
          {
            department: oldName,
            isDeleted: { $ne: true }
          },
          {
            $set: {
              department: department.name
            }
          },
          { session }
        )

      }

    })

    res.status(200).json({
      success: true,
      message: "Department updated successfully"
    })

  } catch (error) {

    const allowedErrors = [
      "Department not found",
      "Department already exists",
      "Invalid department head"
    ]

    res.status(400).json({
      message: allowedErrors.includes(error.message)
        ? error.message
        : "Unable to update department"
    })

  } finally {

    await session.endSession()

  }
}

// Assign Employee

const assignEmployee = async (req, res) => {

  const session = await mongoose.startSession()

  try {

    const { employeeId } = req.body

    if (
      typeof employeeId !== "string" ||
      !employeeId.trim()
    ) {

      return res.status(400).json({
        message: "Employee ID is required"
      })

    }

    await session.withTransaction(async () => {

      const department = await Department
        .findById(req.params.id)
        .session(session)

      if (!department) {
        throw new Error("Department not found")
      }

      const filter = {
        employeeId: employeeId.trim().toUpperCase(),
        isDeleted: { $ne: true }
      }

      if (req.user.role === "HR") {
        filter.role = "Employee"
      }

      const employee = await User.findOne(
        filter
      ).session(session)

      if (!employee) {
        throw new Error("Employee not found or access denied")
      }

      await Department.updateMany(
        {
          head: employee._id,
          _id: { $ne: department._id }
        },
        {
          $set: { head: null }
        },
        { session }
      )

      await User.updateOne(
        { _id: employee._id },
        {
          $set: {
            department: department.name
          }
        },
        { session }
      )

    })

    res.status(200).json({
      success: true,
      message: "Employee assigned successfully"
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to assign employee. Check Employee ID and permissions."
    })

  } finally {

    await session.endSession()

  }
}

// Department Members

const getDepartmentMembers = async (req, res) => {

  try {

    const department = await Department.findById(
      req.params.id
    )

    if (!department || (req.user.role === "Manager" && department.name !== req.user.department)) {
      return res.status(404).json({
        message: "Department not found"
      })
    }

    const employees = await User.find({
      department: department.name,
      isDeleted: { $ne: true }
    })
      .select(
        "name employeeId designation isActive role"
      )
      .sort({ name: 1 })

    res.status(200).json({
      success: true,
      employees
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to fetch department members"
    })

  }
}

// Delete Department

const deleteDepartment = async (req, res) => {

  try {

    const department = await Department.findById(
      req.params.id
    )

    if (!department) {

      return res.status(404).json({
        message: "Department not found"
      })

    }

    const employeeCount = await User.countDocuments({
      department: department.name,
      isDeleted: { $ne: true }
    })

    if (employeeCount > 0) {

      return res.status(400).json({
        message: "Transfer employees before deleting this department"
      })

    }

    await Department.findByIdAndDelete(
      department._id
    )

    res.status(200).json({
      success: true,
      message: "Department deleted successfully"
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to delete department"
    })

  }
}

module.exports = {
  addDepartment,
  getDepartments,
  updateDepartment,
  deleteDepartment,
  assignEmployee,
  getDepartmentMembers
}