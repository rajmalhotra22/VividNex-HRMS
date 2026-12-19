const express = require("express")

const router = express.Router()

const {
  addEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
  getEmployeeStats
} = require("../controllers/employeeController")

const {
  protect,
  authorize
} = require("../middleware/authMiddleware")

router.use(protect)

router.get(
  "/stats",
  authorize("Admin", "HR"),
  getEmployeeStats
)

router.get(
  "/",
  authorize("Admin", "HR", "Manager"),
  getEmployees
)

router.post(
  "/",
  authorize("Admin", "HR"),
  addEmployee
)

router.get(
  "/:id",
  authorize("Admin", "HR"),
  getEmployeeById
)

router.put(
  "/:id",
  authorize("Admin", "HR"),
  updateEmployee
)

router.delete(
  "/:id",
  authorize("Admin"),
  deleteEmployee
)

module.exports = router