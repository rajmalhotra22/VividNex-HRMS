import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts"

const colors = ["#2563eb", "#0ea5e9", "#8b5cf6", "#14b8a6", "#f59e0b", "#ef4444"]

function ChartCard({ title, children, darkMode }) {
  return (
    <section className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${darkMode ? "border-slate-700 bg-[#111f35]" : "border-slate-100 bg-white"}`}>
      <h3 className={`mb-4 text-sm font-bold ${darkMode ? "text-slate-100" : "text-slate-800"}`}>{title}</h3>
      {children}
    </section>
  )
}

function EmptyChart() {
  return <div className="flex h-56 items-center justify-center text-sm text-slate-400">No onboarding data for this view yet.</div>
}

export default function OnboardingCharts({ charts = {}, darkMode }) {
  const axis = {
    tick: { fill: darkMode ? "#94a3b8" : "#64748b", fontSize: 11 },
    axisLine: { stroke: darkMode ? "#334155" : "#e2e8f0" },
    tickLine: false
  }
  const gridColor = darkMode ? "#26364d" : "#edf2f7"
  const tooltipStyle = {
    background: darkMode ? "#0f172a" : "#ffffff",
    border: `1px solid ${darkMode ? "#334155" : "#e2e8f0"}`,
    borderRadius: 12,
    color: darkMode ? "#e2e8f0" : "#1e293b"
  }
  const hasData = (key) => Array.isArray(charts[key]) && charts[key].length > 0

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ChartCard title="Monthly joining trends" darkMode={darkMode}>
        {hasData("monthlyJoiners") ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyJoiners} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                <XAxis dataKey="month" {...axis} />
                <YAxis allowDecimals={false} {...axis} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="count" name="New joiners" stroke="#2563eb" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyChart />}
      </ChartCard>

      <ChartCard title="Department-wise new joiners" darkMode={darkMode}>
        {hasData("departmentJoiners") ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.departmentJoiners} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                <XAxis dataKey="department" {...axis} />
                <YAxis allowDecimals={false} {...axis} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="New joiners" fill="#2563eb" radius={[7, 7, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyChart />}
      </ChartCard>

      <ChartCard title="Onboarding completion funnel" darkMode={darkMode}>
        {hasData("completionFunnel") ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.completionFunnel} layout="vertical" margin={{ top: 8, right: 18, left: 18, bottom: 0 }}>
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                <XAxis type="number" allowDecimals={false} {...axis} />
                <YAxis type="category" dataKey="status" width={125} {...axis} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Employees" fill="#0ea5e9" radius={[0, 7, 7, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyChart />}
      </ChartCard>

      {[
        ["documentStatuses", "Document verification status"],
        ["probationStatuses", "Probation status distribution"]
      ].map(([key, title]) => (
        <ChartCard key={key} title={title} darkMode={darkMode}>
          {hasData(key) ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={charts[key]} dataKey="count" nameKey={key === "documentStatuses" ? "status" : "status"} innerRadius={58} outerRadius={88} paddingAngle={3}>
                    {charts[key].map((item, index) => <Cell key={`${item.status}-${index}`} fill={colors[index % colors.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyChart />}
          {hasData(key) && (
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs">
              {charts[key].map((item, index) => (
                <span key={item.status} className="inline-flex items-center gap-1.5 text-slate-500">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
                  {item.status} · {item.count}
                </span>
              ))}
            </div>
          )}
        </ChartCard>
      ))}
    </div>
  )
}
