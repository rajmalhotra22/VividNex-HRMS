// Paired punch exports only. No raw biometric fields or free-form columns.
export function parseClock(text, csv) {
  if (!csv) return JSON.parse(text)
  const [header, ...lines] = text.trim().split(/\r?\n/)
  const keys = ["employeeId", "eventId", "date", "start", "end", "minutes"]
  if (header !== keys.join(",")) throw Error("Unexpected columns")
  return lines.map((line) => {
    const fields = line.split(",")
    if (fields.length !== keys.length || fields.some((field) => !field || /["\r\n]/.test(field)))
      throw Error("Invalid paired clock row")
    return Object.fromEntries(keys.map((key, i) => [key, fields[i].trim()]))
  })
}
