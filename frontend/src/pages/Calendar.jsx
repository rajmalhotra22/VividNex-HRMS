import api from "../services/api"
import { useState } from "react"
import toast from "react-hot-toast"
import { Form, View } from "../components/Workspace"
import { save, useData } from "../services/workspace"
import { download } from "../utils/reportExport"
export default function Calendar({ user }) {
  const [date, set] = useState(new Date(Date.now() + 19800000).toISOString().slice(0, 10))
  const [period, view] = useState("Month")
  const start =
    period === "Month"
      ? date.slice(0, 7) + "-01"
      : period === "Year"
        ? date.slice(0, 4) + "-01-01"
        : date
  const end = new Date(
    period === "Week"
      ? Date.parse(date) + 6 * 86400000
      : Date.UTC(+date.slice(0, 4), period === "Month" ? +date.slice(5, 7) : 12, 0),
  )
    .toISOString()
    .slice(0, 10)
  const { data, error, reload } = useData("/calendar?start=" + start + "&end=" + end)
  const byDate = new Map()
  for (const event of [...(data?.items || []), ...(data?.events || [])]) {
    if (!byDate.has(event.date)) byDate.set(event.date, [])
    byDate.get(event.date).push(event)
  }
  const hr = ["HR", "Admin"].includes(user.role)
  async function load(e) {
    try {
      const rows = JSON.parse(await e.target.files[0].text())
      if (Array.isArray(rows) && confirm("Import " + rows.length + " calendar entries?"))
        await save("/calendar", rows, reload)
    } catch {
      toast.error("Choose a JSON calendar export")
    }
  }
  return (
    <View title="Company calendar" error={error}>
      {data && (
        <>
          <div className="row">
            <input
              type="date"
              aria-label="Select date"
              value={date}
              onChange={(e) => e.target.value && set(e.target.value)}
            />
            {["Week", "Month", "Year"].map((p) => (
              <button key={p} className={period === p ? "primary" : ""} onClick={() => view(p)}>
                {p}
              </button>
            ))}
          </div>
          <a className="underline" href={api.defaults.baseURL + "/integrations/calendar.ics"}>
            Download calendar for Outlook or Google
          </a>
          {hr && (
            <details className="panel">
              <summary>Manage holidays and working days</summary>
              <Form
                path="/calendar"
                label="Save"
                fields={[
                  ["title", "Title"],
                  ["kind", "Scope", data.kinds],
                  ["date", "Date", "date"],
                  ["department", "Eligible department", "text", true],
                  ["region", "Region for a regional closure", "text", true],
                  [
                    "eligibleIds",
                    "Regional employee IDs (comma separated, blank for whole department)",
                    "text",
                    true,
                  ],
                ]}
                done={reload}
              />
              <Form
                path="/calendar/week"
                fields={[
                  [
                    "off",
                    "Weekly days off (Sun 0 to Sat 6)",
                    "text",
                    false,
                    (data.off || [0, 6]).join(","),
                  ],
                ]}
                done={reload}
                label="Set leave calendar"
                confirm="Change working days for future leave requests?"
              />
              <button
                onClick={() => download("calendar.json", JSON.stringify(data.items), "application/json")}
              >
                Export holidays
              </button>
              <label>
                Import JSON
                <input type="file" accept=".json" onChange={load} />
              </label>
            </details>
          )}
          <p>
            Company and department closures affect working days. To apply a regional closure, specify
            both the region and its eligible department. Other regional, optional and restricted entries
            are informational.
          </p>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
            {Array.from({ length: 1 + (Date.parse(end) - Date.parse(start)) / 86400000 }, (_, i) => {
              const d = new Date(Date.parse(start) + i * 86400000)
              const key = d.toISOString().slice(0, 10)
              return (
                <div key={key} className="panel break-words">
                  <strong>
                    {d.toLocaleDateString("en-IN", {
                      timeZone: "UTC",
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </strong>
                  {(byDate.get(key) || []).map((a, j) => (
                    <p key={j} className="border-l-2 border-blue-500 pl-2">
                      {a.kind} {a.title} {a.region} {a.department}
                      {hr && a.eligibleIds?.length > 0 && (
                        <span className="block">Limited to {a.eligibleIds.join(", ")}</span>
                      )}
                      {a.conflicts > 0 && (
                        <strong className="block text-amber-700 dark:text-amber-300">
                          {a.conflicts} scheduled shifts. Review Rosters.
                        </strong>
                      )}
                      {hr && a._id && (
                        <button
                          onClick={() =>
                            confirm("Archive this entry?") &&
                            save("/calendar/" + a._id + "/archive", {}, reload)
                          }
                        >
                          Archive
                        </button>
                      )}
                    </p>
                  ))}
                </div>
              )
            })}
          </div>
        </>
      )}
    </View>
  )
}
