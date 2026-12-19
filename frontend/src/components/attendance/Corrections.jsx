import { parseClock } from "../../utils/timeClock"
import toast from "react-hot-toast"
import { Form } from "../Workspace"
import { useData, save } from "../../services/workspace"
export default function Corrections({ user, attendance, refresh }) {
  const { data, error, reload } = useData("/corrections")
  function done() {
    reload()
    refresh()
  }
  const closed = attendance.filter((r) => !r.isOpen && r.checkIn && r.checkOut)
  const total = (key) => closed.reduce((sum, r) => sum + (r[key] || 0), 0)
  async function importTimes(e) {
    const file = e.target.files[0]
    e.target.value = ""
    if (!file) return
    try {
      if (file.size > 64000) throw Error()
      const rows = parseClock(await file.text(), /\.csv$/i.test(file.name))
      const keys = ["employeeId", "eventId", "date", "start", "end", "minutes"]
      if (
        !Array.isArray(rows) ||
        !rows.length ||
        rows.length > 100 ||
        rows.some(
          (r) =>
            !r ||
            Object.keys(r).some((k) => !keys.includes(k)) ||
            !keys.every((k) => ["number", "string"].includes(typeof r[k])),
        )
      )
        throw Error()
      if (confirm("Queue " + rows.length + " time records for independent review?"))
        await save("/corrections/import", rows, reload)
    } catch {
      toast.error("Use plain CSV or a JSON array of up to 100 paired time records under 64 KB")
    }
  }
  return (
    <details className="workspace panel">
      <summary className="cursor-pointer">Monthly activity and missed punches</summary>
      <p>
        {closed.length} completed sessions · {(total("workingSeconds") / 3600).toFixed(1)} hours ·{" "}
        {total("lateMinutes")} min late · {total("earlyMinutes")} min early · {total("overtimeMinutes")}{" "}
        min overtime
      </p>
      {data?.importEnabled && (
        <label>
          Time clock JSON or plain CSV for review. CSV header must be
          employeeId,eventId,date,start,end,minutes. Never include biometric data.
          <input type="file" accept=".json,.csv" onChange={importTimes} />
        </label>
      )}
      <div className="row">
        {attendance.map((r) => (
          <span
            className={
              "rounded p-2 " +
              (r.isOpen
                ? "bg-amber-500/20"
                : r.workingSeconds >= 28800
                  ? "bg-emerald-500/25"
                  : "bg-blue-500/15")
            }
            key={r._id}
            title={r.status}
          >
            {r.date.slice(-2)} · {r.workMode || "Office"} · {(r.workingSeconds / 3600).toFixed(1)} h · OT{" "}
            {r.overtimeMinutes || 0} min
          </span>
        ))}
      </div>
      <p>Enter full corrected times in India. An earlier end time means next day.</p>
      <Form
        label="Request correction"
        done={reload}
        path="/corrections"
        fields={[
          ["date", "Work date", "date"],
          ["start", "In", "time"],
          ["end", "Out", "time"],
          ["minutes", "Break minutes", "number", false, 0],
          ["reason", "Reason (5+ characters)"],
        ]}
      />
      {error && <p>{error}</p>}
      {data?.items.map((i) => (
        <div key={i._id} className="panel">
          <p>
            {i.employeeId} · {i.date} · {i.status} · {i.reason} {i.decision}
          </p>
          <p>
            {[i.checkIn, i.checkOut]
              .map((t) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }))
              .join(" – ")}{" "}
            · Break {i.breakSeconds / 60} min
          </p>
          {user._id !== i.employee && user._id !== i.importedBy && i.status === "Pending" && (
            <Form
              fields={[
                ["status", "Decision", ["Approved", "Rejected"]],
                ["decision", "Review note"],
              ]}
              path={"/corrections/" + i._id}
              confirm="Apply attendance decision?"
              done={done}
              label="Confirm"
            />
          )}
        </div>
      ))}
    </details>
  )
}
