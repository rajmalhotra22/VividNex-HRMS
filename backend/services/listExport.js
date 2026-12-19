const { once } = require("node:events")
const { text } = require("./workspace")
function search(filter, query, fields) {
  if (!query) return filter
  const re = new RegExp(text(query, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
  return { $and: [filter, { $or: fields.map((field) => ({ [field]: re })) }] }
}
function line(values) {
  return (
    values
      .map((value) => {
        const raw = String(value ?? "")
        const safe = /^[\s\p{Cc}]*[=+@-]/u.test(raw) ? "'" + raw : raw
        return '"' + safe.replaceAll('"', '""') + '"'
      })
      .join(",") + "\r\n"
  )
}
async function csv(res, name, header, query, columns) {
  res.locals.exportFormat = "CSV"
  res.attachment(name + ".csv").type("text/csv")
  res.write(line(header))
  const abort = new AbortController()
  res.once("close", () => abort.abort())
  try {
    for await (const row of query.lean().cursor()) {
      if (res.destroyed) break
      if (!res.write(line(columns(row)))) await once(res, "drain", { signal: abort.signal })
    }
    if (!res.destroyed) res.end()
  } catch (err) {
    if (!abort.signal.aborted) throw err
  }
}
module.exports = { search, line, csv }
