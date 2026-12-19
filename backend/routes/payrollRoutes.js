const express = require("express")

const router = express.Router()

const {
  getPayrollEmployees,
  generatePayroll,
  getPayrolls,
  getMyPayslips,
  updatePayroll,
  markAsPaid,
  getPayrollAnalytics,
  getPayrollAudit
} = require("../controllers/payrollController")

const {
  protect,
  authorize
} = require("../middleware/authMiddleware")

router.use(protect)

router.get(
  "/my",
  getMyPayslips
)

router.get(
  "/employees",
  authorize("Admin", "HR"),
  getPayrollEmployees
)

router.get(
  "/analytics",
  authorize("Admin", "HR"),
  getPayrollAnalytics
)

router.get(
  "/",
  authorize("Admin", "HR"),
  getPayrolls
)

router.post(
  "/generate",
  authorize("Admin", "HR"),
  generatePayroll
)

router.put(
  "/:id",
  authorize("Admin", "HR"),
  updatePayroll
)

router.put(
  "/:id/pay",
  authorize("Admin", "HR"),
  markAsPaid
)

router.get(
  "/:id/audit",
  authorize("Admin"),
  getPayrollAudit
)

module.exports = router