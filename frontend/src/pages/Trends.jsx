import { useState } from "react"
import { View } from "../components/Workspace"
import { useData } from "../services/workspace"
export default function Trends() {
  const [metric, set] = useState("Hiring")
  const [department, scope] = useState("")
  const rate = metric === "Department attrition"
  const [benchmark, choose] = useState("")
  const { data, error } = useData(
    "/trends?metric=" +
      encodeURIComponent(metric) +
      (rate && department ? "&department=" + encodeURIComponent(department) : "") +
      (metric === "Skill gaps" && benchmark ? "&benchmark=" + benchmark : ""),
  )
  return (
    <View title="Workforce trends" error={error}>
      {data && (
        <>
          <div className="panel">
            <label>
              Workforce metric
              <select value={metric} onChange={(e) => set(e.target.value)}>
                {data.metrics.map((m) => (
                  <option key={m} value={m}>
                    {m === "Tasks"
                      ? "Workload · tasks"
                      : m === "Training"
                        ? "Training demand · enrollments"
                        : m}
                  </option>
                ))}
              </select>
            </label>
            {rate && (
              <form
                className="row"
                onSubmit={(event) => {
                  event.preventDefault()
                  scope(event.currentTarget.department.value.trim())
                }}
              >
                <label>
                  Department
                  <input name="department" required maxLength={100} defaultValue={department} />
                </label>
                <button>Show attrition</button>
              </form>
            )}
            {metric === "Skill gaps" && (
              <label>
                Assessment benchmark
                <select value={benchmark} onChange={(e) => choose(e.target.value)}>
                  <option value="">Choose target</option>
                  {[2, 3, 4, 5].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            )}
            {data.note ? (
              <p>{data.note}</p>
            ) : (
              <p>
                Hiring counts joiners. Exits counts completed cases. Productivity counts completed tasks.
                Training counts enrollments. Late and overtime count affected attendance records.
              </p>
            )}
            <h2>{data.valid} / 12 usable months</h2>
            {metric === "Skill gaps" ? null : data.inputs ? (
              <>
                <h2>
                  {data.period} estimate · {data.estimate}
                  {rate ? "%" : " records"}
                </h2>
                <p>
                  Trailing three-month average of {data.inputs.join(", ")}. Mean absolute error over nine
                  rolling forecasts was {data.mae} {rate ? "percentage points" : "records"}. Largest
                  absolute error was {data.worstError} {rate ? "percentage points" : "records"}.
                </p>
              </>
            ) : (
              <strong>
                Insufficient history. Each of the last twelve complete months needs at least five
                distinct employees.
              </strong>
            )}
            <p>
              Descriptive baseline only. No calibrated confidence interval. Seasonality, incomplete
              source coverage and policy changes can affect results.
            </p>
          </div>
          <div className="panel">
            {data.rows.map((r) => (
              <div key={r.group} className="row">
                {r.group}
                <meter
                  aria-label={r.group + (rate ? " attrition percent" : " records")}
                  min={0}
                  max={rate ? 100 : Math.max(...data.rows.map((r) => r.records))}
                  value={r.records}
                  className="h-6 w-1/2"
                />
                {r.records}
                {rate && "% · " + r.exits + " exits of " + r.people}
              </div>
            ))}
            {!data.rows.length && "No publishable monthly groups."}
          </div>
        </>
      )}
    </View>
  )
}
