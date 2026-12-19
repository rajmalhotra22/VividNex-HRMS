const mongoose = require("mongoose")

const Leave = require("../models/Leave")
const User = require("../models/User")
const Attendance = require("../models/Attendance")
const Department = require("../models/Department")

const {
  getIndiaDate
} = require("../utils/attendanceTime")

const {
  isValidDate,
  calculateLeaveDates
} = require("../utils/leavePolicy")

const pendingStatuses = [
  "Pending",
  "Manager Approved"
]

function fail(message, status = 400) {

  const error = new Error(message)

  error.publicMessage = message
  error.status = status

  throw error
}

function handleError(res, error) {

  if (error.code === 11000) {

    return res.status(409).json({
      message: "An attendance record already exists for these dates"
    })

  }

  return res.status(error.status || 500).json({
    message:
      error.publicMessage ||
      "Unable to process leave request"
  })
}

// Prevent simultaneous balance changes

async function lockEmployee(employeeId, session) {

  const result = await User.updateOne(
    {
      _id: employeeId,
      isDeleted: { $ne: true },
      isActive: true
    },
    {
      $inc: { __v: 1 }
    },
    { session }
  )

  if (!result.matchedCount) {
    fail("Employee account is unavailable")
  }
}

// Calculate Balance

async function getBalanceData(employeeId, year, session) {

  const query = Leave.find({
    employee: employeeId,
    year,
    status: {
      $in: [
        "Pending",
        "Manager Approved",
        "Approved"
      ]
    }
  }).select("leaveType totalDays status")

  if (session) {
    query.session(session)
  }

  const leaves = await query.lean()

  const credits = await require("../services/leaveCredits").credits(employeeId,year,session)
  return credits.map(
    ({type,total,earned,carried,encashed}) => {

      const approved = leaves
        .filter((leave) =>
          leave.leaveType === type &&
          leave.status === "Approved"
        )
        .reduce(
          (sum, leave) => sum + leave.totalDays,
          0
        )

      const pending = leaves
        .filter((leave) =>
          leave.leaveType === type &&
          pendingStatuses.includes(leave.status)
        )
        .reduce(
          (sum, leave) => sum + leave.totalDays,
          0
        )

      return {
        type,
        total, earned, carried, encashed,
        used: approved,
        pending,
        remaining: total - approved,
        available: total - approved - pending
      }
    }
  )
}

// Apply Leave

const applyLeave = async (req, res) => {

  const session = await mongoose.startSession()

  try {

    const {
      leaveType,
      startDate,
      endDate,
      reason
    } = req.body

    if (
      typeof leaveType !== "string" ||
      !leaveType.trim()
    ) {
      fail("Invalid leave type")
    }

    if (
      !isValidDate(startDate) ||
      !isValidDate(endDate)
    ) {
      fail("Please select valid dates")
    }

    if (endDate < startDate) {
      fail("End date cannot be before start date")
    }

    if (startDate < getIndiaDate()) {
      fail("Past dates are not allowed")
    }

    if (
      startDate.slice(0, 4) !==
      endDate.slice(0, 4)
    ) {
      fail("Please apply separately for each year")
    }

    if (
      typeof reason !== "string" ||
      reason.trim().length < 5 ||
      reason.trim().length > 1000
    ) {
      fail("Enter a valid leave reason")
    }

    const workingDates = calculateLeaveDates(
      startDate,
      endDate,
      await require("../models/Holiday").calendar(req.user.department, startDate, endDate, req.user.employeeId)
    )

    if (!workingDates.length) {
      fail("Selected dates contain no working days")
    }

    const portion = req.body.portion ?? "Full"
    if (!["Full","Morning","Afternoon"].includes(portion) ||
        (portion !== "Full" && startDate !== endDate)) {
      fail("Half-day leave requires a single working date")
    }
    const totalDays = portion === "Full" ? workingDates.length : 0.5

    const year = Number(startDate.slice(0, 4))

    let newLeave

    await session.withTransaction(async () => {

      await lockEmployee(req.user._id, session)

      const existingLeave = await Leave.findOne({
        employee: req.user._id,
        workingDates: {
          $in: workingDates
        },
        status: {
          $in: [
            "Pending",
            "Manager Approved",
            "Approved"
          ]
        }
      }).session(session)

      if (existingLeave) {
        fail("A leave request already exists for these dates")
      }

      const attendance = await Attendance.findOne({
        employee: req.user._id,
        date: {
          $in: workingDates
        }
      }).session(session)

      if (attendance) {
        fail("Attendance already exists for selected dates")
      }

      const balances = await getBalanceData(
        req.user._id,
        year,
        session
      )

      const balance = balances.find(
        (item) => item.type === leaveType
      )

      if (!balance) fail("Unknown leave type for this year")
      if (totalDays > balance.available) {
        fail("Insufficient leave balance")
      }

      const employee = await User.findById(
        req.user._id
      ).select("department role").session(session)

      let managerId = null

      if (
        employee.role === "Employee" &&
        employee.department
      ) {

        const department = await Department.findOne({
          name: employee.department
        }).session(session)

        if (department?.head) {

          const manager = await User.findOne({
            _id: department.head,
            role: "Manager",
            department: employee.department,
            isActive: true,
            isDeleted: { $ne: true }
          }).session(session)

          if (
            manager &&
            manager._id.toString() !==
            req.user._id.toString()
          ) {

            managerId = manager._id

          }
        }
      }

      const created = await Leave.create(
        [
          {
            employee: req.user._id,
            leaveType,
            startDate,
            endDate,
            workingDates,
            totalDays,
            portion,
            year,
            reason: reason.trim(),
            assignedManager: managerId
          }
        ],
        { session }
      )

      newLeave = created[0]

    })

    res.status(201).json({
      success: true,
      message: "Leave request submitted successfully",
      leave: newLeave
    })

  } catch (error) {

    handleError(res, error)

  } finally {

    await session.endSession()

  }
}

// My Leave Balance

const getLeaveBalance = async (req, res) => {

  try {

    const year = Number(
      req.query.year ||
      getIndiaDate().slice(0, 4)
    )

    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100
    ) {
      fail("Invalid year")
    }

    const balances = await getBalanceData(
      req.user._id,
      year
    )

    res.status(200).json({
      success: true,
      year,
      today: getIndiaDate(),
      balances
    })

  } catch (error) {

    handleError(res, error)

  }
}

// My Leave History

const getMyLeaves = async (req, res) => {

  try {

    const year = Number(
      req.query.year ||
      getIndiaDate().slice(0, 4)
    )

    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100
    ) {
      fail("Invalid year")
    }

    const leaves = await Leave.find({
      employee: req.user._id,
      year
    })
      .populate("reviewedBy", "name")
      .populate("managerApprovedBy", "name")
      .sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      leaves
    })

  } catch (error) {

    handleError(res, error)

  }
}

// Cancel Leave

const cancelLeave = async (req, res) => {

  const session = await mongoose.startSession()

  try {

    if (!mongoose.isValidObjectId(req.params.id)) {
      fail("Invalid leave ID")
    }

    await session.withTransaction(async () => {

      await lockEmployee(req.user._id, session)

      const leave = await Leave.findOne({
        _id: req.params.id,
        employee: req.user._id
      }).session(session)

      if (!leave) {
        fail("Leave request not found", 404)
      }

      if (
        ![
          "Pending",
          "Manager Approved",
          "Approved"
        ].includes(leave.status)
      ) {
        fail("This leave cannot be cancelled")
      }

      if (
        leave.status === "Approved" &&
        leave.startDate <= getIndiaDate()
      ) {
        fail("Contact HR to cancel an ongoing leave")
      }

      if (leave.status === "Approved") {

        await Attendance.deleteMany(
          {
            employee: req.user._id,
            leaveRequest: leave._id,
            status: "On Leave"
          },
          { session }
        )

      }

      leave.status = "Cancelled"

      leave.cancelledAt = new Date()

      await leave.save({ session })

    })

    res.status(200).json({
      success: true,
      message: "Leave cancelled successfully"
    })

  } catch (error) {

    handleError(res, error)

  } finally {

    await session.endSession()

  }
}

// Approval Queue

const getLeaveRequests = async (req, res) => {

  try {

    const filter = {
      employee: {
        $ne: req.user._id
      }
    }

    if (req.user.role === "Manager") {

      filter.assignedManager = req.user._id

      filter.status = "Pending"

    } else {

      filter.$or = [
        {
          status: "Pending",
          assignedManager: null
        },
        {
          status: "Manager Approved"
        }
      ]

    }

    const leaves = await Leave.find(filter)
      .populate(
        "employee",
        "name employeeId department designation"
      )
      .sort({ createdAt: 1 })

    res.status(200).json({
      success: true,
      leaves
    })

  } catch (error) {

    handleError(res, error)

  }
}

// Approve or Reject Leave

const reviewLeave = async (req, res) => {

  const session = await mongoose.startSession()

  try {

    const {
      action,
      comment = ""
    } = req.body

    if (!mongoose.isValidObjectId(req.params.id)) {
      fail("Invalid leave ID")
    }

    if (!["Approve", "Reject"].includes(action)) {
      fail("Invalid action")
    }

    if (
      typeof comment !== "string" ||
      comment.length > 500
    ) {
      fail("Invalid review comment")
    }

    if (action === "Reject" && !comment.trim()) {
      fail("Please provide a rejection reason")
    }

    let resultMessage = ""

    await session.withTransaction(async () => {

      const leave = await Leave.findById(
        req.params.id
      ).session(session)

      if (!leave) {
        fail("Leave request not found", 404)
      }

      if (
        leave.employee.toString() ===
        req.user._id.toString()
      ) {
        fail("You cannot review your own leave", 403)
      }

      if (!pendingStatuses.includes(leave.status)) {
        fail("Leave request already processed")
      }

      await lockEmployee(leave.employee, session)

      if (req.user.role === "Manager") {

        if (
          leave.status !== "Pending" ||
          leave.assignedManager?.toString() !==
            req.user._id.toString()
        ) {
          fail("Access denied", 403)
        }

      } else if (
        leave.assignedManager &&
        leave.status === "Pending"
      ) {

        fail("Manager approval is required first")

      }

      if (action === "Reject") {

        leave.status = "Rejected"

        resultMessage = "Leave rejected successfully"

      } else if (req.user.role === "Manager") {

        leave.status = "Manager Approved"

        leave.managerApprovedBy = req.user._id

        resultMessage = "Leave forwarded to HR for final approval"

      } else {

        const balances = await getBalanceData(leave.employee, leave.year, session)
        if (!balances.some(item => item.type === leave.leaveType && item.available >= 0)) {
          fail("Leave policy or balance changed. Review pending applications.", 409)
        }
        if (leave.startDate < getIndiaDate()) {
          fail("Leave start date has passed")
        }

        const existingAttendance =
          await Attendance.findOne({
            employee: leave.employee,
            date: {
              $in: leave.workingDates
            }
          }).session(session)

        if (existingAttendance) {
          fail("Attendance already exists for selected dates")
        }

        const scheduled = leave.totalDays !== 0.5 && await require("../models/Roster").Roster.exists({
          employee: leave.employee,
          $or: leave.workingDates.map(date => {
            const start = new Date(date + "T00:00:00+05:30")
            return { starts: { $lt: new Date(+start + 86400000) }, ends: { $gt: start } }
          })
        }).session(session)
        if (scheduled) fail("Move conflicting roster shifts before approving leave", 409)

        const attendanceRecords =
          leave.workingDates.map((date) => ({
            employee: leave.employee,
            date,
            status: "On Leave",
            isOpen: false,
            leaveRequest: leave._id,
            remarks: leave.leaveType
          }))

        if (leave.totalDays !== 0.5) await Attendance.insertMany(
          attendanceRecords,
          { session }
        )

        leave.status = "Approved"

        resultMessage = "Leave approved successfully"

      }

      leave.reviewedBy = req.user._id

      leave.reviewedAt = new Date()

      leave.reviewComment = comment.trim()

      await leave.save({ session })

    })

    res.status(200).json({
      success: true,
      message: resultMessage
    })

  } catch (error) {

    handleError(res, error)

  } finally {

    await session.endSession()

  }
}

// Dashboard Leave Analytics

const getLeaveAnalytics = async (req, res) => {

  try {

    const today = getIndiaDate()

    const month = today.slice(0, 7)

    const distribution = await Leave.aggregate([
      {
        $match: {
          status: "Approved"
        }
      },
      {
        $unwind: "$workingDates"
      },
      {
        $match: {
          workingDates: {
            $regex: `^${month}-`
          }
        }
      },
      {
        $group: {
          _id: "$leaveType",
          days: { $sum: 1 }
        }
      }
    ])

    const onLeaveToday = await Leave.countDocuments({
      status: "Approved",
      workingDates: today
    })

    const pendingRequests = await Leave.countDocuments({
      status: {
        $in: pendingStatuses
      }
    })

    const totalDays = distribution.reduce(
      (sum, item) => sum + item.days,
      0
    )

    res.status(200).json({
      success: true,
      month,
      distribution,
      totalDays,
      onLeaveToday,
      pendingRequests
    })

  } catch (error) {

    handleError(res, error)

  }
}

module.exports = {
  getBalanceData,
  applyLeave,
  getLeaveBalance,
  getMyLeaves,
  cancelLeave,
  getLeaveRequests,
  reviewLeave,
  getLeaveAnalytics
}