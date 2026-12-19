function parseAsiaKolkataDateTime(value) {
  if (typeof value !== "string") return null
  const localMatch = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  let date
  if (localMatch) {
    const [, yearText, monthText, dayText, hourText, minuteText] = localMatch
    const year = Number(yearText)
    const month = Number(monthText)
    const day = Number(dayText)
    const hour = Number(hourText)
    const minute = Number(minuteText)
    const localDate = new Date(Date.UTC(year, month - 1, day, hour, minute))
    if (localDate.getUTCFullYear() !== year || localDate.getUTCMonth() !== month - 1 ||
        localDate.getUTCDate() !== day || hour > 23 || minute > 59) return null
    date = new Date(localDate.getTime() - (5 * 60 + 30) * 60 * 1000)
  } else {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
      return null
    }
    date = new Date(value)
    if (!Number.isFinite(date.getTime())) return null
  }
  return Number.isFinite(date.getTime()) ? date : null
}

function formatAsiaKolkataDateTime(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) return ""
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`
}

module.exports = {
  formatAsiaKolkataDateTime,
  parseAsiaKolkataDateTime
}
