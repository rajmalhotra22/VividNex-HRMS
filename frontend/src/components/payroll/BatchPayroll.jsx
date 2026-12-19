import { useState } from "react"
import { save, useData } from "../../services/workspace"
import { formatMoney } from "../../utils/payrollUtils"
import toast from "react-hot-toast"
export default function BatchPayroll({ month, employees, payrolls, done }) {
  const { data, error } = useData("/policies")
  const [codes, select] = useState([])
  const [template, choose] = useState("")
  const [busy, wait] = useState(false)
  const source = data?.templates.find((t) => t._id === template)
  const existing = new Set(payrolls.map((r) => r.employeeId))
  const available = employees.filter((e) => !existing.has(e.employeeId))
  const selected = available.filter((e) => codes.includes(e.employeeId))
  async function submit() {
    if (
      !source ||
      !selected.length ||
      busy ||
      !confirm(
        "Prepare " + selected.length + " pending records for " + month + " with the same template?",
      )
    )
      return
    wait(true)
    await save(
      "/policies/batch",
      { month, employeeIds: selected.map((p) => p.employeeId), template, version: source.updatedAt },
      (result) => {
        toast.success(result.prepared + " payroll drafts ready for review")
        select([])
        done()
      },
    )
    wait(false)
  }
  return (
    <details className="workspace panel">
      <summary>Prepare payroll from a template</summary>
      {error && <p role="alert">{error}</p>}
      {data && !data.templates.length && <p>Save a salary template in Generate Salary first.</p>}
      <p>
        All selected employees receive the same amounts. Review deductions, overtime and leave
        adjustments individually before approval.
      </p>
      <select aria-label="Salary template" value={template} onChange={(e) => choose(e.target.value)}>
        <option value="">Select a template</option>
        {data?.templates.map((t) => (
          <option key={t._id} value={t._id}>
            {t.name}
          </option>
        ))}
      </select>
      <div className="max-h-52 overflow-auto">
        {available.map((e) => (
          <label key={e.employeeId} className="flex gap-2">
            <input
              type="checkbox"
              checked={codes.includes(e.employeeId)}
              onChange={(ev) =>
                select(
                  ev.target.checked
                    ? [...codes, e.employeeId]
                    : codes.filter((id) => id !== e.employeeId),
                )
              }
            />
            {e.employeeId} · {e.name}
          </label>
        ))}
      </div>
      {source && (
        <p>
          {month} · {selected.length} selected · Net each {formatMoney(source.amounts.netSalary)} · Total{" "}
          {formatMoney((Math.round(source.amounts.netSalary * 100) * selected.length) / 100)}
        </p>
      )}
      <button
        className="primary"
        disabled={busy || !source || !selected.length || selected.length > 100}
        onClick={submit}
      >
        Prepare for review
      </button>
    </details>
  )
}
