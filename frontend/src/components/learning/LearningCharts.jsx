import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts"

const palette = ["#2563eb", "#0f766e", "#8b5cf6", "#f59e0b", "#ec4899", "#64748b"]

function ChartCard({ title, children, darkMode }) {
  return (
    <section className={`min-w-0 rounded-2xl border p-5 shadow-sm ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-200 bg-white"}`}>
      <h3 className={`mb-4 text-sm font-bold ${darkMode ? "text-slate-100" : "text-slate-800"}`}>{title}</h3>
      {children}
    </section>
  )
}

function LearningCharts({ overview, darkMode }) {
  const analytics = overview?.analytics || {}
  const axis = darkMode ? "#94a3b8" : "#64748b"
  const grid = darkMode ? "#334155" : "#e2e8f0"
  const tooltipStyle = {
    backgroundColor: darkMode ? "#0f172a" : "#ffffff",
    border: `1px solid ${grid}`,
    borderRadius: 12,
    color: darkMode ? "#f8fafc" : "#0f172a"
  }

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <ChartCard title="Learning activity" darkMode={darkMode}>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={analytics.monthlyActivity || []} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={grid} strokeDasharray="4 4" />
              <XAxis dataKey="name" tick={{ fill: axis, fontSize: 12 }} />
              <YAxis yAxisId="left" tick={{ fill: axis, fontSize: 12 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: axis, fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="learners" name="Learners" stroke="#2563eb" strokeWidth={3} dot={false} />
              <Line yAxisId="right" type="monotone" dataKey="learningHours" name="Hours" stroke="#14b8a6" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="Department completion" darkMode={darkMode}>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.departmentProgress || []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={grid} strokeDasharray="4 4" />
              <XAxis dataKey="name" tick={{ fill: axis, fontSize: 11 }} interval={0} angle={-12} height={48} />
              <YAxis tick={{ fill: axis, fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Bar dataKey="assigned" name="Assigned" fill="#93c5fd" radius={[4, 4, 0, 0]} />
              <Bar dataKey="completed" name="Completed" fill="#2563eb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="Monthly completions" darkMode={darkMode}>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.completionTrends || []} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={grid} strokeDasharray="4 4" />
              <XAxis dataKey="name" tick={{ fill: axis, fontSize: 12 }} />
              <YAxis tick={{ fill: axis, fontSize: 12 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="completed" name="Completions" fill="#0f766e" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="Skills developed" darkMode={darkMode}>
        {analytics.skillTrends?.length ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analytics.skillTrends} dataKey="completions" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={3}>
                  {analytics.skillTrends.map((item, index) => <Cell key={`${item.name}-${index}`} fill={palette[index % palette.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className={`flex h-64 items-center justify-center rounded-xl text-sm ${darkMode ? "bg-slate-900/60 text-slate-400" : "bg-slate-50 text-slate-500"}`}>
            Skill activity will appear as learning records are completed.
          </div>
        )}
      </ChartCard>
    </div>
  )
}

export default LearningCharts
