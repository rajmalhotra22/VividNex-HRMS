const Payroll = require("../models/Payroll")

const User = require("../models/User")

const calculateSalary = require(
  "../utils/salaryCalculator"
)

const {
  getIndiaDate
} = require("../utils/attendanceTime")

function validMonth(month) {

  return (
    typeof month === "string" &&
    /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
  )

}

// Get Employees For Payroll

const getPayrollEmployees = async (req, res) => {

  try {

    const employees = await User.find({
      isActive: true,
      isDeleted: { $ne: true }
    })
      .select(
        "employeeId name department designation joiningDate +salary"
      )
      .sort({ name: 1 })

    res.status(200).json({
      success: true,
      employees
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to load employees"
    })

  }
}

// Generate Salary

const generatePayroll = async (req, res) => {

  try {

    const {
      employeeId,
      month,
      remarks
    } = req.body

    if (
      typeof employeeId !== "string" ||
      !employeeId.trim()
    ) {

      return res.status(400).json({
        message: "Select an employee"
      })

    }

    if (!validMonth(month)) {

      return res.status(400).json({
        message: "Invalid salary month"
      })

    }

    if (month > getIndiaDate().slice(0, 7)) {

      return res.status(400).json({
        message: "Future payroll is not allowed"
      })

    }

    const employee = await User.findOne({
      employeeId: employeeId.trim().toUpperCase(),
      isActive: true,
      isDeleted: { $ne: true }
    })

    if (!employee) {

      return res.status(404).json({
        message: "Active employee not found"
      })

    }

    if (
      employee.joiningDate &&
      month < getIndiaDate(
        employee.joiningDate
      ).slice(0, 7)
    ) {

      return res.status(400).json({
        message: "Selected month is before joining date"
      })

    }

    const existing = await Payroll.findOne({
      employee: employee._id,
      month
    })

    if (existing) {

      return res.status(409).json({
        message: "Salary already generated for this month"
      })

    }

    let salary

    try {

      salary = calculateSalary(req.body)

    } catch (error) {

      return res.status(400).json({
        message: error.message
      })

    }

    const payroll = await Payroll.create({

      employee: employee._id,

      employeeId: employee.employeeId,

      employeeName: employee.name,

      department: employee.department || "Unassigned",

      designation: employee.designation || employee.role,

      month,

      ...salary,

      remarks:
        typeof remarks === "string"
          ? remarks.trim()
          : "",

      reviewRequired: true,
      generatedBy: req.user._id,

      auditLog: [
        {
          action: "Payroll Generated",
          performedBy: req.user._id,
          netSalary: salary.netSalary
        }
      ]

    })

    res.status(201).json({
      success: true,
      message: "Salary generated successfully",
      payroll
    })

  } catch (error) {

    if (error.code === 11000) {

      return res.status(409).json({
        message: "Payroll already exists"
      })

    }

    res.status(500).json({
      message: "Unable to generate payroll"
    })

  }
}

// Get Monthly Payroll

const getPayrolls = async (req, res) => {

  try {

    const month =
      req.query.month ||
      getIndiaDate().slice(0, 7)

    if (!validMonth(month)) {

      return res.status(400).json({
        message: "Invalid month"
      })

    }

    const payrolls = await Payroll.find({
      month
    })
      .select("-auditLog")
      .sort({ createdAt: -1 })

    const totalExpenses = payrolls.reduce(
      (sum, item) =>
        sum + Math.round(item.netSalary * 100),
      0
    ) / 100

    const paidAmount = payrolls
      .filter((item) => item.status === "Paid")
      .reduce(
        (sum, item) =>
          sum + Math.round(item.netSalary * 100),
        0
      ) / 100

    const pendingAmount = Number(
      (totalExpenses - paidAmount).toFixed(2)
    )

    const paidEmployees = payrolls.filter(
      (item) => item.status === "Paid"
    ).length

    res.status(200).json({

      success: true,

      payrolls,

      summary: {
        month,
        totalEmployees: payrolls.length,
        totalExpenses,
        paidAmount,
        pendingAmount,
        paidEmployees,

        pendingEmployees:
          payrolls.length - paidEmployees
      }

    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to fetch payroll records"
    })

  }
}

// Get My Payslips

const getMyPayslips = async (req, res) => {

  try {

    const payrolls = await Payroll.find({
      employee: req.user._id
    })
      .select(
        "-auditLog -generatedBy -paidBy -lastEditor -approvedBy"
      )
      .sort({ month: -1 })

    res.status(200).json({
      success: true,
      payrolls
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to load payslips"
    })

  }
}

// Update Pending Payroll

const updatePayroll = async (req, res) => {

  try {

    let salary

    try {

      salary = calculateSalary(req.body)

    } catch (error) {

      return res.status(400).json({
        message: error.message
      })

    }

    const previous = await Payroll.findById(req.params.id).lean()
    if (!previous) return res.status(404).json({ message: "Payroll unavailable" })
    const priorAmounts = Object.fromEntries(Object.keys(salary).map(key=>[key,previous[key] || 0]))

    const payroll = await Payroll.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "Pending",
        approvedAt: null,
        updatedAt: req.body.version ? new Date(req.body.version) : previous.updatedAt
      },
      {
        $set: {
          lastEditor: req.user._id,
          ...salary,

          remarks:
            typeof req.body.remarks === "string"
              ? req.body.remarks.trim()
              : ""
        },

        $push: {
          auditLog: {
            action: "Payroll Updated",
            priorAmounts,
            revisedAmounts: salary,
            performedBy: req.user._id,
            netSalary: salary.netSalary
          }
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    )

    if (!payroll) {

      return res.status(400).json({
        message: "Payroll not found or already paid"
      })

    }

    res.status(200).json({
      success: true,
      message: "Payroll updated successfully",
      payroll
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to update payroll"
    })

  }
}

// Mark Salary As Paid

const markAsPaid = async (req, res) => {

  try {

    const {
      paymentMode,
      transactionReference
    } = req.body

    const modes = [
      "Bank Transfer",
      "UPI",
      "Cheque",
      "Cash"
    ]

    if (!modes.includes(paymentMode)) {

      return res.status(400).json({
        message: "Invalid payment mode"
      })

    }

    if (
      paymentMode !== "Cash" &&
      (
        typeof transactionReference !== "string" ||
        !transactionReference.trim()
      )
    ) {

      return res.status(400).json({
        message: "Payment reference is required"
      })

    }

    const payroll = await require("mongoose").connection.transaction(async session => {
      const record = await Payroll.findOneAndUpdate(
        {
          _id: req.params.id,
          status: "Pending",
          $or:[{reviewRequired:{$ne:true}},{approvedAt:{$ne:null}}]
        },
        {
          $set: {
  
            status: "Paid",
  
            paymentDate: new Date(),
  
            paymentMode,
  
            transactionReference:
              typeof transactionReference === "string"
                ? transactionReference.trim()
                : "",
  
            paidBy: req.user._id
          },
  
          $push: {
            auditLog: {
              action: "Marked as Paid",
              performedBy: req.user._id
            }
          }
        },
        {
          session,
          returnDocument: "after",
          runValidators: true
        }
      )
  
      if (record) await require("../services/reimbursements").reconcile(record, req.user, session)
      return record
    })

    if (!payroll) {

      return res.status(400).json({
        message: "Payroll not found or already paid"
      })

    }

    res.status(200).json({
      success: true,
      message: "Payment status updated successfully",
      payroll
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to update payment status"
    })

  }
}

// Dashboard Payroll Analytics

const getPayrollAnalytics = async (req, res) => {

  try {

    const currentMonth = getIndiaDate().slice(0, 7)

    const [year, month] = currentMonth
      .split("-")
      .map(Number)

    const months = []

    for (let i = 5; i >= 0; i--) {

      const date = new Date(
        Date.UTC(year, month - 1 - i, 1)
      )

      months.push({
        key: date.toISOString().slice(0, 7),

        name: date.toLocaleDateString("en-IN", {
          month: "short",
          timeZone: "UTC"
        })
      })

    }

    const records = await Payroll.aggregate([
      {
        $match: {
          month: {
            $in: months.map((item) => item.key)
          }
        }
      },

      {
        $group: {

          _id: "$month",

          total: {
            $sum: "$netSalary"
          },

          gross: {
            $sum: "$grossSalary"
          },

          paid: {
            $sum: {
              $cond: [
                { $eq: ["$status", "Paid"] },
                "$netSalary",
                0
              ]
            }
          },

          employees: {
            $sum: 1
          }
        }
      }
    ])

    const data = months.map((item) => {

      const record = records.find(
        (entry) => entry._id === item.key
      )

      return {

        month: item.name,

        monthKey: item.key,

        salary: Number(
          (record?.total || 0).toFixed(2)
        ),

        gross: Number(
          (record?.gross || 0).toFixed(2)
        ),

        paid: Number(
          (record?.paid || 0).toFixed(2)
        ),

        employees: record?.employees || 0
      }
    })

    const latest = data[data.length - 1]

    res.status(200).json({

      success: true,

      data,

      currentMonth,

      monthlyExpenses: latest.salary,

      paidAmount: latest.paid,

      pendingAmount: Number(
        (latest.salary - latest.paid).toFixed(2)
      )

    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to fetch payroll analytics"
    })

  }
}

// Payroll Audit History

const getPayrollAudit = async (req, res) => {

  try {

    const payroll = await Payroll.findById(
      req.params.id
    )
      .select(
        "employeeId employeeName month auditLog"
      )
      .populate(
        "auditLog.performedBy",
        "name employeeId"
      )

    if (!payroll) {

      return res.status(404).json({
        message: "Payroll not found"
      })

    }

    res.status(200).json({
      success: true,
      payroll
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to load payroll history"
    })

  }
}

module.exports = {
  getPayrollEmployees,
  generatePayroll,
  getPayrolls,
  getMyPayslips,
  updatePayroll,
  markAsPaid,
  getPayrollAnalytics,
  getPayrollAudit
}