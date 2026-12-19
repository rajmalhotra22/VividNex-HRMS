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

const colors = ["#2563eb", "#06b6d4", "#8b5cf6", "#f59e0b", "#10b981"]

function ChartCard({ title, children, darkMode }) {
  return (
    <section className={`rounded-2xl border p-5 shadow-sm ${darkMode ? "border-slate-700 bg-[#152238]" : "border-slate-100 bg-white"}`}>
      <h3 className={`mb-4 text-sm font-bold ${darkMode ? "text-white" : "text-slate-800"}`}>{title}</h3>
      {children}
    </section>
  )
}

function ChartEmpty({ darkMode }) {
  return (
    <div className={`flex h-56 items-center justify-center rounded-xl text-sm ${darkMode ? "bg-slate-800/60 text-slate-400" : "bg-slate-50 text-slate-500"}`}>
      Performance data will appear as reviews and goals are recorded.
    </div>
  )
}

function PerformanceCharts({ analytics, darkMode }) {
  const scoreTrend = analytics?.scoreTrend?.filter((item) => item.averageScore !== null) || []
  const goalStatus = analytics?.goalStatus?.filter((item) => item.value > 0) || []
  const scoreBands = analytics?.scoreBands?.filter((item) => item.value > 0) || []
  const departmentPerformance = analytics?.departmentPerformance || []
  const competencyGaps = analytics?.competencyGaps || []
  const axisColor = darkMode ? "#94a3b8" : "#64748b"
  const gridColor = darkMode ? "#334155" : "#e2e8f0"
  const tooltipStyle = {
    backgroundColor: darkMode ? "#0f172a" : "#ffffff",
    border: `1px solid ${gridColor}`,
    borderRadius: 12,
    color: darkMode ? "#e2e8f0" : "#0f172a"
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <ChartCard title="Performance score trend" darkMode={darkMode}>
        {scoreTrend.length ? (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={scoreTrend} margin={{ top: 8, right: 12, bottom: 4, left: -18 }}>
              <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
              <YAxis domain={[0, 5]} tick={{ fill: axisColor, fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="averageScore" name="Average score" stroke="#2563eb" strokeWidth={3} dot={{ r: 4 }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        ) : <ChartEmpty darkMode={darkMode} />}
      </ChartCard>

      <ChartCard title="Goal progress distribution" darkMode={darkMode}>
        {goalStatus.length ? (
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={goalStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {goalStatus.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ color: axisColor }} />
            </PieChart>
          </ResponsiveContainer>
        ) : <ChartEmpty darkMode={darkMode} />}
      </ChartCard>

      <ChartCard title="Final review score distribution" darkMode={darkMode}>
        {scoreBands.length ? (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={scoreBands} margin={{ top: 8, right: 12, bottom: 4, left: -18 }}>
              <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="value" name="Reviews" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <ChartEmpty darkMode={darkMode} />}
      </ChartCard>

      <ChartCard title="Department performance" darkMode={darkMode}>
        {departmentPerformance.length ? (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={departmentPerformance} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 16 }}>
              <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 5]} tick={{ fill: axisColor, fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={90} tick={{ fill: axisColor, fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="averageScore" name="Average score" fill="#06b6d4" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <ChartEmpty darkMode={darkMode} />}
      </ChartCard>

      <ChartCard title="Competency skill gaps" darkMode={darkMode}>
        {competencyGaps.length ? (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={competencyGaps} margin={{ top: 8, right: 12, bottom: 4, left: -18 }}>
              <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 10 }} />
              <YAxis domain={[0, 4]} tick={{ fill: axisColor, fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="gap" name="Gap from proficiency (5)" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : <ChartEmpty darkMode={darkMode} />}
      </ChartCard>
    </div>
  )
}

export default PerformanceCharts
