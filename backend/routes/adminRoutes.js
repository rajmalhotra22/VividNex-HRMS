const express = require("express")

const router = express.Router()

const {
  getUsers,
  changeRole,
  changeStatus
} = require("../controllers/adminController")

const {
  protect,
  authorize
} = require("../middleware/authMiddleware")

router.use(protect)

router.use(authorize("Admin"))

router.get("/users", getUsers)

router.put("/users/:id/role", changeRole)

router.put("/users/:id/status", changeStatus)

module.exports = router