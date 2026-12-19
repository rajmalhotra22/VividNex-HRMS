const express = require("express")

const router = express.Router()

const {
  applyLeave,
  getLeaveBalance,
  getMyLeaves,
  cancelLeave,
  getLeaveRequests,
  reviewLeave,
  getLeaveAnalytics
} = require("../controllers/leaveController")

const {
  protect,
  authorize
} = require("../middleware/authMiddleware")

router.use(protect)

router.post(
  "/apply",
  applyLeave
)

router.get(
  "/balance",
  getLeaveBalance
)

router.get(
  "/my",
  getMyLeaves
)

router.put(
  "/:id/cancel",
  cancelLeave
)

router.get(
  "/requests",
  authorize("Admin", "HR", "Manager"),
  getLeaveRequests
)

router.put(
  "/:id/review",
  authorize("Admin", "HR", "Manager"),
  reviewLeave
)

router.get(
  "/analytics",
  authorize("Admin", "HR"),
  getLeaveAnalytics
)

module.exports = router