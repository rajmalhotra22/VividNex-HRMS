const LEAVE_LIMITS = {
  "Casual Leave": 12,
  "Sick Leave": 10,
  "Paid Leave": 15
}

function isValidDate(value) {

  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false
  }

  const date = new Date(
    `${value}T00:00:00Z`
  )

  if (Number.isNaN(date.getTime())) {
    return false
  }

  return date.toISOString().slice(0, 10) === value
}

function calculateLeaveDates(startDate, endDate, { off = [0, 6], holidays = [] } = {}) {

  const start = new Date(
    `${startDate}T00:00:00Z`
  )

  const end = new Date(
    `${endDate}T00:00:00Z`
  )

  const dates = []

  const current = new Date(start)

  while (current <= end) {

    const day = current.getUTCDay()

    if (!off.includes(day) && !holidays.includes(current.toISOString().slice(0,10))) {

      dates.push(
        current.toISOString().slice(0, 10)
      )

    }

    current.setUTCDate(
      current.getUTCDate() + 1
    )

  }

  return dates
}

module.exports = {
  LEAVE_LIMITS,
  isValidDate,
  calculateLeaveDates
}