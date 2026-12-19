const express = require("express")

const router = express.Router()

const User = require("../models/User")

const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
  addComment,
  getTaskStats,
  getTaskEmployees
} = require("../controllers/taskController")

const {
  protect,
  authorize
} = require("../middleware/authMiddleware")

// JWT Authentication

router.use(protect)

// Load Current User Details

router.use(async (req, res, next) => {
  try {
    const userId = req.user?._id || req.user?.id

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login"
      })
    }

    const user = await User.findById(userId)
      .select(
        "name employeeId role department isActive accountActivated"
      )

    if (
      !user ||
      !user.isActive ||
      !user.accountActivated
    ) {
      return res.status(403).json({
        success: false,
        message: "Account unavailable"
      })
    }

    req.user = user

    next()

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to verify user"
    })
  }
})

// Task Statistics

router.get(
  "/stats",
  getTaskStats
)

// Get Employees for Task Assignment

router.get(
  "/employees",
  authorize("Admin", "HR", "Manager"),
  getTaskEmployees
)

// Get All Accessible Tasks

router.get(
  "/",
  getTasks
)

// Create Task

router.post(
  "/",
  authorize("Admin", "HR", "Manager"),
  createTask
)

// Get Single Task

router.get(
  "/:id",
  getTaskById
)

// Update Task Details

router.put(
  "/:id",
  authorize("Admin", "HR", "Manager"),
  updateTask
)

// Update Task Status and Progress

router.patch(
  "/:id/status",
  updateTaskStatus
)

// Add Comment

router.post(
  "/:id/comments",
  addComment
)

// Delete Task

router.delete(
  "/:id",
  authorize("Admin", "HR"),
  deleteTask
)

module.exports = router