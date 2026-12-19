const Task = require("../models/Task")
const User = require("../models/User")
const mongoose = require("mongoose")
const crypto = require("crypto")

const statuses = [
  "To Do",
  "In Progress",
  "In Review",
  "Completed"
]

const priorities = [
  "Low",
  "Medium",
  "High",
  "Urgent"
]

const employeeFields =
  "name employeeId department designation profilePhoto"

function createTaskId() {
  return "TSK-" + crypto.randomBytes(6)
    .toString("hex")
    .toUpperCase()
}

function getUserId(user) {
  return user._id || user.id
}

function isManagement(user) {
  return ["Admin", "HR"].includes(user.role)
}

function canCreate(user) {
  return ["Admin", "HR", "Manager"].includes(user.role)
}

function getTaskFilter(user) {
  const filter = {
    isDeleted: false
  }

  if (isManagement(user)) {
    return filter
  }

  if (
    user.role === "Manager" &&
    user.department &&
    user.department !== "Unassigned"
  ) {
    filter.$or = [
      { department: user.department },
      { assignedTo: getUserId(user) }
    ]

    return filter
  }

  filter.assignedTo = getUserId(user)

  return filter
}

function isValidId(id) {
  return (
    typeof id === "string" &&
    mongoose.Types.ObjectId.isValid(id)
  )
}

function parseDate(value, endOfDay = false) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null
  }

  const check = new Date(`${value}T00:00:00Z`)

  if (
    Number.isNaN(check.getTime()) ||
    check.toISOString().slice(0, 10) !== value
  ) {
    return null
  }

  const time = endOfDay
    ? "23:59:59.999"
    : "00:00:00.000"

  return new Date(`${value}T${time}+05:30`)
}

function handleError(res, error) {
  console.error("Task error:", error.name)

  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Invalid task details"
    })
  }

  return res.status(500).json({
    success: false,
    message: "Unable to process task request"
  })
}

async function getAssignableEmployee(user, id) {
  if (!isValidId(id)) return null

  const filter = {
    _id: id,
    isActive: true,
    accountActivated: true
  }

  if (user.role === "Manager") {
    if (
      !user.department ||
      user.department === "Unassigned"
    ) {
      return null
    }

    filter.department = user.department
    filter.role = "Employee"
  }

  return User.findOne(filter).select(
    "name employeeId department"
  )
}

// GET EMPLOYEES

exports.getTaskEmployees = async (req, res) => {
  try {
    if (!canCreate(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      })
    }

    const filter = {
      isActive: true,
      accountActivated: true
    }

    if (req.user.role === "Manager") {
      if (
        !req.user.department ||
        req.user.department === "Unassigned"
      ) {
        return res.json({
          success: true,
          employees: []
        })
      }

      filter.department = req.user.department
      filter.role = "Employee"
    }

    const employees = await User.find(filter)
      .select(employeeFields)
      .sort({ name: 1 })

    res.json({
      success: true,
      employees
    })
  } catch (error) {
    handleError(res, error)
  }
}

// CREATE TASK

exports.createTask = async (req, res) => {
  try {
    if (!canCreate(req.user)) {
      return res.status(403).json({
        success: false,
        message: "You cannot create tasks"
      })
    }

    const {
      title,
      description = "",
      assignedTo,
      priority = "Medium",
      startDate,
      dueDate
    } = req.body

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return res.status(400).json({
        message: "Enter a valid task title"
      })
    }

    if (
      typeof description !== "string" ||
      description.length > 5000
    ) {
      return res.status(400).json({
        message: "Invalid task description"
      })
    }

    if (!priorities.includes(priority)) {
      return res.status(400).json({
        message: "Invalid priority"
      })
    }

    const start = parseDate(startDate)
    const due = parseDate(dueDate, true)

    if (!start || !due || due < start) {
      return res.status(400).json({
        message: "Please select valid task dates"
      })
    }

    const employee = await getAssignableEmployee(
      req.user,
      assignedTo
    )

    if (!employee) {
      return res.status(400).json({
        message: "Employee unavailable for assignment"
      })
    }

    const task = await Task.create({
      taskId: createTaskId(),

      title: title.trim(),

      description: description.trim(),

      assignedTo: employee._id,

      assignedBy: getUserId(req.user),

      department: employee.department || "Unassigned",

      priority,

      startDate: start,

      dueDate: due,

      activities: [
        {
          performedBy: getUserId(req.user),
          action: `Task created and assigned to ${employee.name}`
        }
      ]
    })

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      task
    })
  } catch (error) {
    handleError(res, error)
  }
}

// GET ALL ACCESSIBLE TASKS

exports.getTasks = async (req, res) => {
  try {
    const filter = getTaskFilter(req.user)

    const { status, priority, search } = req.query

    if (statuses.includes(status)) {
      filter.status = status
    }

    if (priorities.includes(priority)) {
      filter.priority = priority
    }

    if (typeof search === "string" && search.trim()) {
      const escaped = search
        .trim()
        .slice(0, 100)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

      filter.$and = [
        {
          $or: [
            { title: { $regex: escaped, $options: "i" } },
            { taskId: { $regex: escaped, $options: "i" } }
          ]
        }
      ]
    }

    const tasks = await Task.find(filter)
      .populate("assignedTo", employeeFields)
      .populate("assignedBy", "name employeeId")
      .select("-activities")
      .sort({ createdAt: -1 })
      .lean()

    const result = tasks.map((task) => {
      const { comments, ...details } = task

      return {
        ...details,

        commentCount: comments?.length || 0,

        isOverdue:
          task.status !== "Completed" &&
          task.dueDate < new Date()
      }
    })

    res.json({
      success: true,
      total: result.length,
      tasks: result
    })
  } catch (error) {
    handleError(res, error)
  }
}

// GET SINGLE TASK

exports.getTaskById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      })
    }

    const task = await Task.findOne({
      _id: req.params.id,
      ...getTaskFilter(req.user)
    })
      .populate("assignedTo", employeeFields)
      .populate("assignedBy", "name employeeId")
      .populate(
        "comments.user",
        "name employeeId profilePhoto"
      )
      .populate(
        "activities.performedBy",
        "name employeeId"
      )

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      })
    }

    res.json({
      success: true,
      task
    })
  } catch (error) {
    handleError(res, error)
  }
}

// UPDATE TASK

exports.updateTask = async (req, res) => {
  try {
    if (!canCreate(req.user)) {
      return res.status(403).json({
        message: "Access denied"
      })
    }

    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      })
    }

    const task = await Task.findOne({
      _id: req.params.id,
      ...getTaskFilter(req.user)
    })

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      })
    }

    if (
      req.user.role === "Manager" &&
      (
        !req.user.department ||
        req.user.department === "Unassigned" ||
        task.department !== req.user.department
      )
    ) {
      return res.status(403).json({
        message: "Access denied"
      })
    }

    const {
      title,
      description = "",
      assignedTo,
      priority,
      startDate,
      dueDate
    } = req.body

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 150 ||
      typeof description !== "string" ||
      description.length > 5000
    ) {
      return res.status(400).json({
        message: "Invalid task details"
      })
    }

    if (!priorities.includes(priority)) {
      return res.status(400).json({
        message: "Invalid priority"
      })
    }

    const start = parseDate(startDate)
    const due = parseDate(dueDate, true)

    if (!start || !due || due < start) {
      return res.status(400).json({
        message: "Invalid task dates"
      })
    }

    const employee = await getAssignableEmployee(
      req.user,
      assignedTo
    )

    if (!employee) {
      return res.status(400).json({
        message: "Invalid employee"
      })
    }

    task.title = title.trim()
    task.description = description.trim()
    task.priority = priority
    task.assignedTo = employee._id
    task.department = employee.department || "Unassigned"
    task.startDate = start
    task.dueDate = due

    task.activities.push({
      performedBy: getUserId(req.user),
      action: `Task details updated. Assigned to ${employee.name}`
    })

    await task.save()

    res.json({
      success: true,
      message: "Task updated successfully",
      task
    })
  } catch (error) {
    handleError(res, error)
  }
}

// UPDATE STATUS AND PROGRESS

exports.updateTaskStatus = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      })
    }

    const task = await Task.findOne({
      _id: req.params.id,
      ...getTaskFilter(req.user)
    })

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      })
    }

    const { status, progress } = req.body

    if (!statuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid task status"
      })
    }

    if (
      progress !== undefined &&
      (
        !Number.isInteger(progress) ||
        progress < 0 ||
        progress > 100
      )
    ) {
      return res.status(400).json({
        message: "Progress must be between 0 and 100"
      })
    }

    const previousStatus = task.status

    task.status = status

    if (status === "Completed") {
      task.progress = 100

      if (previousStatus !== "Completed") {
        task.completedAt = new Date()
      }
    } else {
      task.completedAt = null

      if (status === "To Do") {
        task.progress = 0
      } else if (progress !== undefined) {
        task.progress = Math.min(progress, 99)
      } else if (status === "In Review") {
        task.progress = 90
      } else if (previousStatus !== status) {
        task.progress = 25
      }
    }

    task.activities.push({
      performedBy: getUserId(req.user),

      action:
        `${previousStatus} → ${status} ` +
        `(${task.progress}% completed)`
    })

    await task.save()

    res.json({
      success: true,
      message: "Task status updated",
      task
    })
  } catch (error) {
    handleError(res, error)
  }
}

// ADD COMMENT

exports.addComment = async (req, res) => {
  try {
    const { message } = req.body

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 2000
    ) {
      return res.status(400).json({
        message: "Enter a valid comment"
      })
    }

    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      })
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        ...getTaskFilter(req.user)
      },

      {
        $push: {
          comments: {
            user: getUserId(req.user),
            message: message.trim()
          },

          activities: {
            performedBy: getUserId(req.user),
            action: "Added a comment"
          }
        }
      },

      {
        returnDocument: "after",
        runValidators: true
      }
    ).populate(
      "comments.user",
      "name employeeId profilePhoto"
    )

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      })
    }

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comments: task.comments
    })
  } catch (error) {
    handleError(res, error)
  }
}

// DELETE TASK

exports.deleteTask = async (req, res) => {
  try {
    if (!isManagement(req.user)) {
      return res.status(403).json({
        message: "Only Admin and HR can delete tasks"
      })
    }

    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid task ID"
      })
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        isDeleted: false
      },

      {
        $set: {
          isDeleted: true
        },

        $push: {
          activities: {
            performedBy: getUserId(req.user),
            action: "Task deleted"
          }
        }
      },

      { returnDocument: "after" }
    )

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      })
    }

    res.json({
      success: true,
      message: "Task deleted successfully"
    })
  } catch (error) {
    handleError(res, error)
  }
}

// TASK ANALYTICS

exports.getTaskStats = async (req, res) => {
  try {
    const tasks = await Task.find(
      getTaskFilter(req.user)
    )
      .select("status priority dueDate progress")
      .lean()

    const now = new Date()

    const totalTasks = tasks.length

    const completed = tasks.filter(
      (item) => item.status === "Completed"
    ).length

    const todo = tasks.filter(
      (item) => item.status === "To Do"
    ).length

    const inProgress = tasks.filter(
      (item) => item.status === "In Progress"
    ).length

    const inReview = tasks.filter(
      (item) => item.status === "In Review"
    ).length

    const overdue = tasks.filter(
      (item) =>
        item.status !== "Completed" &&
        item.dueDate < now
    ).length

    const urgent = tasks.filter(
      (item) =>
        item.priority === "Urgent" &&
        item.status !== "Completed"
    ).length

    const completionRate = totalTasks
      ? Math.round((completed / totalTasks) * 100)
      : 0

    const averageProgress = totalTasks
      ? Math.round(
          tasks.reduce(
            (sum, item) => sum + item.progress,
            0
          ) / totalTasks
        )
      : 0

    res.json({
      success: true,

      totalTasks,
      todo,
      inProgress,
      inReview,
      completed,
      overdue,
      urgent,
      completionRate,
      averageProgress
    })
  } catch (error) {
    handleError(res, error)
  }
}