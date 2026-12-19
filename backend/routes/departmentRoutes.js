const express = require("express")

const router = express.Router()

const {
  addDepartment,
  getDepartments,
  updateDepartment,
  deleteDepartment,
  assignEmployee,
  getDepartmentMembers
} = require("../controllers/departmentController")

const {
  protect,
  authorize
} = require("../middleware/authMiddleware")

router.use(protect)

router.get(
  "/",
  authorize("Admin", "HR", "Manager"),
  getDepartments
)

router.post(
  "/",
  authorize("Admin", "HR"),
  addDepartment
)

router.get(
  "/:id/members",
  authorize("Admin", "HR", "Manager"),
  getDepartmentMembers
)

router.put(
  "/:id",
  authorize("Admin", "HR"),
  updateDepartment
)

router.put(
  "/:id/assign",
  authorize("Admin", "HR"),
  assignEmployee
)

router.delete(
  "/:id",
  authorize("Admin", "HR"),
  deleteDepartment
)

module.exports = router