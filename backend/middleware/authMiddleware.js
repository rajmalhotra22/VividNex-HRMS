const jwt = require("jsonwebtoken")
const User = require("../models/User")

const protect = async (req, res, next) => {
  try {
    const token = req.cookies.token

    if (!token) {
      return res.status(401).json({
        message: "Please login first"
      })
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    )

    if (!decoded.id || !decoded.sessionId) {
      return res.status(401).json({
        message: "Invalid session"
      })
    }

    const user = await User.findOne({
      _id: decoded.id,
      sessionId: decoded.sessionId,
      isActive: true,
      isDeleted: {$ne:true},
      accountActivated: true
    }).select("name email employeeId role profilePhoto lastLogin department designation")

    if (!user) {
      return res.status(401).json({
        message: "Session expired"
      })
    }

    req.user = user
    req.sessionId = decoded.sessionId

    next()

  } catch (error) {
    res.status(401).json({
      message: "Session expired. Please login again."
    })
  }
}

const authorize = (...roles) => {
  const check = (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access Denied"
      })
    }

    next()
  }
  check.allowedRoles = Object.freeze([...roles])
  return check
}

module.exports = {
  protect,
  authorize
}