import { useState } from "react"
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  FunnelChart,
  Funnel,
} from "recharts"
import { save, useData } from "../services/workspace"
import { exportReport } from "../utils/reportExport"
const columns = ["group", "people", "records", "total", "average"]
function Chart({ rows, kind }) {
  const axes = (
    <>
      <XAxis dataKey="group" />
      <YAxis />
      <Tooltip />
    </>
  )
  const series = { dataKey: "total", fill: "#2563eb", stroke: "#4285ef" }
  if (kind === "Heatmap")
    return (
      <div className="row">
        {rows.map((r) => (
          <div
            key={r.group}
            className="rounded-lg p-4 text-white"
            style={{
              background: `hsl(215,70%,${40 - (22 * r.total) / Math.max(1, ...rows.map((x) => x.total))}%)`,
            }}
          >
            {r.group} · {r.total}
          </div>
        ))}
      </div>
    )
  return (
    <ResponsiveContainer height={290} width="100%">
      {kind === "Donut" ? (
        <PieChart>
          <Pie data={rows} nameKey="group" innerRadius={55} {...series} />
          <Tooltip />
        </PieChart>
      ) : kind === "Area" ? (
        <AreaChart data={rows}>
          {axes}
          <Area {...series} />
        </AreaChart>
      ) : kind === "Radar" ? (
        <RadarChart data={rows}>
          <PolarGrid />
          <PolarAngleAxis dataKey="group" />
          <Radar {...series} />
          <Tooltip />
        </RadarChart>
      ) : kind === "Funnel" ? (
        <FunnelChart>
          <Tooltip />
          <Funnel data={rows} nameKey="group" {...series} />
        </FunnelChart>
      ) : kind === "Horizontal" ? (
        <BarChart layout="vertical" data={rows}>
          <YAxis type="category" dataKey="group" />
          <XAxis type="number" />
          <Tooltip />
          <Bar {...series} />
        </BarChart>
      ) : kind === "Stacked" ? (
        <BarChart data={rows}>
          {axes}
          <Bar dataKey="people" stackId="1" fill="#0d9488" />
          <Bar dataKey="additionalRecords" stackId="1" fill="#2563eb" />
        </BarChart>
      ) : (
        <LineChart data={rows}>
          {axes}
          <Line {...series} />
        </LineChart>
      )}
    </ResponsiveContainer>
  )
}
export default function Reports({ user }) {
  const { data, error, reload } = useData("/reports")
  const [measure, choose] = useState("")
  const metric = measure || data?.metrics[0] || ""
  const groups =
    metric === "Engagement"
      ? ["Survey"]
      : ["Attrition", "Leave balance", "Leave utilization"].includes(metric)
        ? ["Department"]
        : metric === "Recruitment"
          ? ["Month", "Status"]
          : ["Month", "Status", "Department"]
  const [report, set] = useState()
  const [sort, order] = useState("group")
  const [ascending, direction] = useState(true)
  const [kind, chart] = useState("Area")
  const [page, turn] = useState(0)
  const [busy, wait] = useState(false)
  const [dates, range] = useState({})
  const [fields, select] = useState(columns)
  async function run(options) {
    wait(true)
    await save("/reports", options, (result) => {
      set(result)
      chart("Area")
      turn(0)
      if (options.name) reload()
    })
    wait(false)
  }
  if (!data) return <p>{error || "Loading reports…"}</p>
  const attrition = report?.options.metric === "Attrition"
  const rows = (report?.rows || [])
    .map((r) => ({ ...r, additionalRecords: Math.max(0, r.records - r.people) }))
    .sort(
      (a, b) =>
        (ascending ? 1 : -1) * (sort === "group" ? a.group.localeCompare(b.group) : a[sort] - b[sort]),
    )
  const list = (s) =>
    s
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
  return (
    <section className="workspace">
      <h1>People analytics</h1>
      <form
        className="panel print:hidden"
        onSubmit={(e) => {
          e.preventDefault()
          const v = Object.fromEntries(new FormData(e.target))
          run({ ...v, employees: list(v.employees || ""), departments: list(v.departments || "") })
        }}
      >
        <div className="row">
          <label>
            Measure
            <select name="metric" onChange={(e) => choose(e.target.value)}>
              {data.metrics.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            Group by
            <select key={metric} name="group">
              {groups.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label>
            Month
            <input
              type="month"
              onChange={(e) => {
                const m = e.target.value
                if (m)
                  range({
                    from: m + "-01",
                    to: new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).toISOString().slice(0, 10),
                  })
              }}
            />
          </label>
          <label>
            FY starting April
            <input
              type="number"
              min="1900"
              max="2200"
              onChange={(e) => {
                const y = +e.target.value
                range({ from: y + "-04-01", to: y + 1 + "-03-31" })
              }}
            />
          </label>
          {["from", "to"].map((k) => (
            <label key={k}>
              {k}
              <input
                type="date"
                name={k}
                required
                value={dates[k] || ""}
                onChange={(e) => range({ ...dates, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <div className="row">
          {user.role !== "Manager" && (
            <label>
              Departments
              <input
                disabled={["Engagement", "Recruitment"].includes(metric)}
                name="departments"
                placeholder="Comma separated"
              />
            </label>
          )}
          <label>
            Employee IDs
            <input
              disabled={["Engagement", "Attrition", "Recruitment"].includes(metric)}
              name="employees"
              placeholder="Comma separated"
            />
          </label>
          <label>
            Save as
            <input name="name" placeholder="Optional preset" />
          </label>
          <button className="primary" disabled={busy}>
            Run report
          </button>
        </div>
        <div className="row">
          {data.saved.map((s) => (
            <div className="row" key={s._id}>
              <button type="button" onClick={() => run(s.options)} disabled={busy}>
                {s.name}
              </button>
              <button
                type="button"
                aria-label={"Delete saved report " + s.name}
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Delete saved settings for " + s.name + "?"))
                    save("/reports/" + s._id, {}, reload, "delete")
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </form>
      <p>
        Groups with fewer than five distinct people are hidden. Departments reflect current assignments.
        {report?.options.metric === "Attrition"
          ? "Only departments with at least five exits and five retained people appear. The opening cohort excludes ambiguous service histories and later hires. Use an end date through today."
          : "Average is total per record."}{" "}
        Leave balance and utilization use the full calendar year of the end date and group active people
        by department.
      </p>
      {report && (
        <div className="panel overflow-x-auto">
          <h2>
            {report.label} · {report.options.from} – {report.options.to}
          </h2>
          {!rows.length ? (
            <p>No groups meet these filters and privacy limits.</p>
          ) : (
            <>
              <div className="row print:hidden">
                <select value={kind} aria-label="Chart" onChange={(e) => chart(e.target.value)}>
                  {["Area", "Line", "Donut", "Horizontal", "Radar", "Stacked", "Heatmap", "Funnel"]
                    .filter((k) => !attrition || !["Stacked", "Donut", "Funnel"].includes(k))
                    .map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                </select>
                {columns.slice(1).map((c) => (
                  <button
                    key={c}
                    aria-pressed={fields.includes(c)}
                    className={fields.includes(c) ? "primary" : ""}
                    onClick={() =>
                      select(fields.includes(c) ? fields.filter((f) => f !== c) : [...fields, c])
                    }
                  >
                    {c}
                  </button>
                ))}
                {["CSV", "Excel XLSX", "PDF"].map((type) => (
                  <button
                    key={type}
                    onClick={() =>
                      exportReport(type, report.label, [
                        fields,
                        ...rows.map((r) => fields.map((f) => r[f])),
                      ])
                    }
                  >
                    {type}
                  </button>
                ))}
                <button onClick={() => window.print()}>Print preview</button>
              </div>
              <p>{kind === "Stacked" ? "People and additional records" : "Total by group"}</p>
              <Chart rows={rows} kind={kind} />
              <table>
                <caption className="sr-only">{report.label} results</caption>
                <thead>
                  <tr>
                    {fields.map((k) => (
                      <th
                        scope="col"
                        key={k}
                        aria-sort={sort === k ? (ascending ? "ascending" : "descending") : "none"}
                      >
                        <button
                          onClick={() => {
                            direction(sort === k ? !ascending : k === "group")
                            order(k)
                            turn(0)
                          }}
                        >
                          {k}{" "}
                          <span aria-hidden="true">{sort === k ? (ascending ? "↑" : "↓") : "↕"}</span>
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr
                      key={r.group}
                      className={Math.floor(i / 20) !== page ? "hidden print:table-row" : ""}
                    >
                      {fields.map((k) => (
                        <td key={k}>{r[k]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="row print:hidden">
                <button disabled={!page} onClick={() => turn(page - 1)}>
                  Previous
                </button>
                <span role="status">
                  Page {page + 1} of {Math.ceil(rows.length / 20)} · {rows.length} groups
                </span>
                <button disabled={(page + 1) * 20 >= rows.length} onClick={() => turn(page + 1)}>
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}
