const User = require("../models/User")

// Get User Accounts

const getUsers = async (req, res) => {

  try {

    const users = await User.find({
      isDeleted: { $ne: true }
    })
      .select(
        "employeeId name email role isActive accountActivated department lastLogin"
      )
      .sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      users
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to fetch users"
    })

  }
}

// Change Role

const changeRole = async (req, res) => {

  try {

    const { role } = req.body

    const allowedRoles = [
      "Admin",
      "HR",
      "Manager",
      "Employee"
    ]

    if (!allowedRoles.includes(role)) {

      return res.status(400).json({
        message: "Invalid role"
      })

    }

    if (
      req.user._id.toString() === req.params.id
    ) {

      return res.status(400).json({
        message: "You cannot change your own role"
      })

    }

    const user = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        isDeleted: { $ne: true },
        accountActivated: { $ne: false }
      },
      {
        $set: {
          role,
          sessionId: null
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    ).select("name employeeId role")

    if (!user) {

      return res.status(404).json({
        message: "User not found or activation pending"
      })

    }

    res.status(200).json({
      success: true,
      message: "User role updated successfully",
      user
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to update role"
    })

  }
}

// Enable or Disable Account

const changeStatus = async (req, res) => {

  try {

    const { isActive } = req.body

    if (typeof isActive !== "boolean") {

      return res.status(400).json({
        message: "Invalid account status"
      })

    }

    if (
      req.user._id.toString() === req.params.id
    ) {

      return res.status(400).json({
        message: "You cannot disable your own account"
      })

    }

    const user = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        accountActivated: { $ne: false },
        isDeleted: { $ne: true }
      },
      {
        $set: {
          isActive,
          sessionId: null
        }
      },
      {
        returnDocument: "after"
      }
    ).select("name employeeId isActive")

    if (!user) {

      return res.status(404).json({
        message: "Account not found or activation pending"
      })

    }

    res.status(200).json({
      success: true,
      message: isActive
        ? "Account enabled successfully"
        : "Account disabled successfully",
      user
    })

  } catch (error) {

    res.status(400).json({
      message: "Unable to update account status"
    })

  }
}

module.exports = {
  getUsers,
  changeRole,
  changeStatus
}