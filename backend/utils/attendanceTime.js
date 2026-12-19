const TIME_ZONE = "Asia/Kolkata"

function getIndiaDate(date = new Date()) {

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date)

  const get = (type) =>
    parts.find((item) => item.type === type).value

  return `${get("year")}-${get("month")}-${get("day")}`
}

function calculateLateMinutes(date) {

  const today = getIndiaDate(date)

  const officeTime = new Date(
    `${today}T09:45:00+05:30`
  )

  const difference = date.getTime() - officeTime.getTime()

  return Math.max(
    0,
    Math.ceil(difference / 60000)
  )
}

function calculateWorkingSeconds(
  attendance,
  currentTime = new Date()
) {

  if (!attendance.checkIn) return 0

  const start = new Date(
    attendance.checkIn
  ).getTime()

  const end = attendance.checkOut
    ? new Date(attendance.checkOut).getTime()
    : currentTime.getTime()

  let totalBreak = attendance.breakSeconds || 0

  if (attendance.breakStart) {

    totalBreak += Math.max(
      0,
      Math.floor(
        (end - new Date(attendance.breakStart).getTime())
        / 1000
      )
    )

  }

  return Math.max(
    0,
    Math.floor((end - start) / 1000) - totalBreak
  )
}

function calculateStatus(workingSeconds) {

  if (workingSeconds >= 8 * 60 * 60) {
    return "Present"
  }

  if (workingSeconds >= 4 * 60 * 60) {
    return "Half Day"
  }

  return "Absent"
}

module.exports = {
  getIndiaDate,
  calculateLateMinutes,
  calculateWorkingSeconds,
  calculateStatus
}