const express = require("express")

const router = express.Router()

const Attendance = require("../models/Attendance")

const {
  getIndiaDate
} = require("../utils/attendanceTime")

const {
  checkIn,
  checkOut,
  startBreak,
  endBreak,
  getTodayAttendance,
  getMyAttendance,
  getTeamAttendance
} = require("../controllers/attendanceController")

const {
  protect,
  authorize
} = require("../middleware/authMiddleware")

router.use(protect)

router.post("/check-in", checkIn)

router.post("/check-out", checkOut)

router.post("/break-start", startBreak)

router.post("/break-end", endBreak)

router.get("/today", getTodayAttendance)

router.get("/my", getMyAttendance)

router.get(
  "/team",
  authorize("Admin", "HR"),
  getTeamAttendance
)

// Dashboard Attendance Graph

router.get(
  "/analytics",
  authorize("Admin", "HR"),

  async (req, res) => {

    try {

      const days = req.query.range === "30"
        ? 30
        : 7

      const today = getIndiaDate()

      const start = new Date(
        `${today}T00:00:00Z`
      )

      start.setUTCDate(
        start.getUTCDate() - days + 1
      )

      const startDate = start
        .toISOString()
        .slice(0, 10)

      const records = await Attendance.aggregate([
        {
          $match: {
            date: {
              $gte: startDate,
              $lte: today
            }
          }
        },
        {
          $group: {
            _id: "$date",

            present: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      "$status",
                      [
                        "Present",
                        "Working",
                        "On Break"
                      ]
                    ]
                  },
                  1,
                  0
                ]
              }
            },

            absent: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "Absent"] },
                  1,
                  0
                ]
              }
            },

            halfDay: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "Half Day"] },
                  1,
                  0
                ]
              }
            },

            late: {
              $sum: {
                $cond: [
                  "$isLate",
                  1,
                  0
                ]
              }
            }
          }
        }
      ])

      const recordMap = new Map(
        records.map((item) => [
          item._id,
          item
        ])
      )

      const data = []

      for (let i = 0; i < days; i++) {

        const current = new Date(start)

        current.setUTCDate(
          start.getUTCDate() + i
        )

        const date = current
          .toISOString()
          .slice(0, 10)

        const record = recordMap.get(date)

        data.push({
          date,

          name: current.toLocaleDateString(
            "en-IN",
            {
              day: "numeric",
              month: "short",
              timeZone: "UTC"
            }
          ),

          present: record?.present || 0,
          absent: record?.absent || 0,
          halfDay: record?.halfDay || 0,
          late: record?.late || 0
        })

      }

      res.status(200).json({
        success: true,
        data
      })

    } catch (error) {

      res.status(500).json({
        message: "Unable to load attendance analytics"
      })

    }
  }
)

module.exports = router