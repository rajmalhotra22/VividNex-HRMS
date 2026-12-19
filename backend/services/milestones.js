const { Visibility } = require("../models/Engagement")
const User = require("../models/User")
const { isValidDate } = require("../utils/leavePolicy")
const { getIndiaDate } = require("../utils/attendanceTime")

function occurrences(user, start, end) {
  const items = []
  for (const [field, label] of [
    ["dateOfBirth", "Birthday"],
    ["joiningDate", "Work anniversary"],
  ]) {
    if (!user[field]) continue
    const original = getIndiaDate(user[field])
    for (let year = +start.slice(0, 4); year <= +end.slice(0, 4); year++) {
      const date = year + original.slice(4)
      if (date > original && date >= start && date <= end && isValidDate(date))
        items.push({ date, title: label + " · " + user.name })
    }
  }
  return items
}
async function milestones(start, end) {
  const ids = await Visibility.distinct("employee", { visible: true })
  if (!ids.length) return []
  const users = await User.find({
    _id: { $in: ids },
    isActive: true,
    isDeleted: { $ne: true },
    accountActivated: true,
  })
    .select("name dateOfBirth joiningDate")
    .lean()
  return users.flatMap((user) => occurrences(user, start, end))
}
module.exports = { occurrences, milestones }
