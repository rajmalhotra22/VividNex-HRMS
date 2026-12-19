const Attendance = require("../models/Attendance")

const User = require("../models/User")

const {
  getIndiaDate,
  calculateLateMinutes,
  calculateWorkingSeconds,
  calculateStatus
} = require("../utils/attendanceTime")

// Check In

const checkIn = async (req, res) => {

  try {

    const now = new Date()

    const roster = await require("../models/Roster").Roster.findOne({
      employee: req.user._id, starts: { $lte: new Date(+now + 3600000) }, ends: { $gt: now }
    }).sort({ starts: 1 })
    const today = roster?.date || getIndiaDate(now)

    const existingAttendance = await Attendance.findOne({
      employee: req.user._id,
      $or: [
        { date: today },
        { isOpen: true }
      ]
    })

    if (existingAttendance) {

      return res.status(400).json({
        message: existingAttendance.isOpen
          ? "You already have an active attendance session"
          : "You have already completed today's attendance"
      })

    }

    const holiday = (await require("../models/Holiday").calendar(req.user.department,today,today,req.user.employeeId)).holidays.length > 0
    const halfLeave = await require("../models/Leave").findOne({
      employee:req.user._id,workingDates:today,status:"Approved",totalDays:0.5
    }).select("portion")
    const lateMinutes = halfLeave?.portion === "Morning" ? 0 : roster
      ? Math.max(0, Math.ceil((now - roster.starts) / 60000) - roster.grace)
      : holiday ? 0 : calculateLateMinutes(now)

    const attendance = await Attendance.create({
      employee: req.user._id,
      date: today,
      workMode: req.body?.workMode || "Office",
      holiday,
      halfLeave:halfLeave?.portion,
      roster: roster?._id,
      scheduledEnd: roster?.ends,
      overtimeThreshold: roster?.overtime,
      checkIn: now,
      isLate: lateMinutes > 0,
      lateMinutes,
      status: "Working",
      isOpen: true
    })

    res.status(201).json({
      success: true,
      message: "Checked in successfully",
      attendance
    })

  } catch (error) {

    if (error.code === 11000) {

      return res.status(409).json({
        message: "Attendance already exists"
      })

    }

    res.status(500).json({
      message: "Unable to check in"
    })

  }
}

// Start Break

const startBreak = async (req, res) => {

  try {

    const attendance =
      await Attendance.findOneAndUpdate(
        {
          employee: req.user._id,
          isOpen: true,
          breakStart: null,
          status: "Working"
        },
        {
          $set: {
            breakStart: new Date(),
            status: "On Break"
          },
          $inc: {
            __v: 1
          }
        },
        {
          returnDocument: "after"
        }
      )

    if (!attendance) {

      return res.status(400).json({
        message: "Check in first or finish your existing break"
      })

    }

    res.status(200).json({
      success: true,
      message: "Break started",
      attendance
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to start break"
    })

  }
}

// End Break

const endBreak = async (req, res) => {

  try {

    const attendance = await Attendance.findOne({
      employee: req.user._id,
      isOpen: true,
      status: "On Break",
      breakStart: { $ne: null }
    })

    if (!attendance) {

      return res.status(400).json({
        message: "No active break found"
      })

    }

    const breakDuration = Math.max(
      0,
      Math.floor(
        (Date.now() - attendance.breakStart.getTime())
        / 1000
      )
    )

    const updated = await Attendance.findOneAndUpdate(
      {
        _id: attendance._id,
        employee: req.user._id,
        isOpen: true,
        __v: attendance.__v,
        status: "On Break"
      },
      {
        $inc: {
          breakSeconds: breakDuration,
          __v: 1
        },
        $set: {
          breakStart: null,
          status: "Working"
        }
      },
      {
        returnDocument: "after"
      }
    )

    if (!updated) {

      return res.status(409).json({
        message: "Attendance changed. Please refresh."
      })

    }

    res.status(200).json({
      success: true,
      message: "Break ended successfully",
      attendance: updated
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to end break"
    })

  }
}

// Check Out

const checkOut = async (req, res) => {

  try {

    const attendance = await Attendance.findOne({
      employee: req.user._id,
      isOpen: true
    })

    if (!attendance) {

      return res.status(400).json({
        message: "No active check-in found"
      })

    }

    if (attendance.breakStart) {

      return res.status(400).json({
        message: "Please end your break before checking out"
      })

    }

    const now = new Date()

    const workingSeconds =
      calculateWorkingSeconds(attendance, now)

    const status = attendance.halfLeave ? "Half Day" : calculateStatus(workingSeconds)

    const updated = await Attendance.findOneAndUpdate(
      {
        _id: attendance._id,
        employee: req.user._id,
        isOpen: true,
        breakStart: null,
        __v: attendance.__v
      },
      {
        $set: {
          checkOut: now,
          ...(attendance.scheduledEnd ? {
            earlyMinutes: attendance.halfLeave === "Afternoon" ? 0 : Math.max(0, Math.floor((attendance.scheduledEnd - now) / 60000)),
            overtimeMinutes: Math.max(0, Math.floor((now - attendance.scheduledEnd) / 60000) - attendance.overtimeThreshold)
          } : {}),
          workingSeconds,
          status,
          isOpen: false
        },
        $inc: {
          __v: 1
        }
      },
      {
        returnDocument: "after"
      }
    )

    if (!updated) {

      return res.status(409).json({
        message: "Attendance changed. Please refresh."
      })

    }

    res.status(200).json({
      success: true,
      message: "Checked out successfully",
      attendance: updated
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to check out"
    })

  }
}

// Today's Attendance

const getTodayAttendance = async (req, res) => {

  try {

    const today = getIndiaDate()

    const attendance = await Attendance.findOne({
      employee: req.user._id,
      $or: [
        { date: today },
        { isOpen: true }
      ]
    }).sort({
      isOpen: -1,
      date: -1
    })

    res.status(200).json({
      success: true,
      attendance,
      today,
      serverTime: new Date(),
      workingSeconds: attendance
        ? calculateWorkingSeconds(attendance)
        : 0
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to fetch today's attendance"
    })

  }
}

// My Monthly Attendance

const getMyAttendance = async (req, res) => {

  try {

    const month = req.query.month ||
      getIndiaDate().slice(0, 7)

    if (
      typeof month !== "string" ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ) {

      return res.status(400).json({
        message: "Invalid month"
      })

    }

    const attendance = await Attendance.find({
      employee: req.user._id,
      date: {
        $regex: `^${month}-`
      }
    }).sort({
      date: -1
    })

    const summary = {
      present: 0,
      absent: 0,
      halfDay: 0,
      late: 0,
      onLeave: 0,
      workingDays: 0,
      totalWorkingSeconds: 0,
      totalBreakSeconds: 0
    }

    attendance.forEach((item) => {

      if (item.status === "Present") {
        summary.present++
      }

      if (item.status === "Absent") {
        summary.absent++
      }

      if (item.status === "Half Day") {
        summary.halfDay++
      }

      if (item.status === "On Leave") {
        summary.onLeave++
      }

      if (item.isLate) {
        summary.late++
      }

      if (item.checkIn) {
        summary.workingDays++
      }

      summary.totalWorkingSeconds +=
        calculateWorkingSeconds(item)

      summary.totalBreakSeconds +=
        item.breakSeconds || 0

      if (item.breakStart) {

        summary.totalBreakSeconds += Math.max(
          0,
          Math.floor(
            (Date.now() - item.breakStart.getTime())
            / 1000
          )
        )

      }

    })

    res.status(200).json({
      success: true,
      attendance,
      summary,
      month
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to load attendance history"
    })

  }
}

// Admin & HR Team Attendance

const getTeamAttendance = async (req, res) => {

  try {

    const date = req.query.date || getIndiaDate()

    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {

      return res.status(400).json({
        message: "Invalid date"
      })

    }

    const employees = await User.find({
      isActive: true,
      isDeleted: { $ne: true }
    }).select(
      "name employeeId department designation profilePhoto joiningDate"
    ).lean()

    const records = await Attendance.find({
      date
    }).lean()

    const recordMap = new Map(
      records.map((record) => [
        record.employee.toString(),
        record
      ])
    )

    const teamAttendance = employees
      .filter((employee) =>
        !employee.joiningDate ||
        getIndiaDate(employee.joiningDate) <= date
      )
      .map((employee) => {

        const record = recordMap.get(
          employee._id.toString()
        )

        return {
          employee,
          checkIn: record?.checkIn || null,
          checkOut: record?.checkOut || null,
          status: record?.status || "Not Marked",
          isLate: record?.isLate || false,
          lateMinutes: record?.lateMinutes || 0,
          workingSeconds: record
            ? calculateWorkingSeconds(record)
            : 0,
          breakSeconds: record?.breakSeconds || 0
        }

      })

    const summary = {
      total: teamAttendance.length,

      present: teamAttendance.filter(
        (item) => [
          "Working",
          "Present",
          "On Break"
        ].includes(item.status)
      ).length,

      absent: teamAttendance.filter(
        (item) => item.status === "Absent"
      ).length,

      halfDay: teamAttendance.filter(
        (item) => item.status === "Half Day"
      ).length,

      onLeave: teamAttendance.filter(
        (item) => item.status === "On Leave"
      ).length,

      late: teamAttendance.filter(
        (item) => item.isLate
      ).length,

      notMarked: teamAttendance.filter(
        (item) => item.status === "Not Marked"
      ).length
    }

    res.status(200).json({
      success: true,
      date,
      attendance: teamAttendance,
      summary
    })

  } catch (error) {

    res.status(500).json({
      message: "Unable to fetch team attendance"
    })

  }
}

module.exports = {
  checkIn,
  checkOut,
  startBreak,
  endBreak,
  getTodayAttendance,
  getMyAttendance,
  getTeamAttendance
}