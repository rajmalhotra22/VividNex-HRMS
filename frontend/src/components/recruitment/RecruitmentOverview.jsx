import { createElement } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts"
import {
  BriefcaseBusiness,
  CalendarCheck2,
  Clock3,
  FileCheck2,
  UserCheck,
  UserRound,
  UserRoundCheck,
  UserRoundX
} from "lucide-react"

const colors = ["#2563eb", "#0ea5e9", "#8b5cf6", "#6366f1", "#f59e0b", "#22c55e", "#ef4444", "#64748b"]
const iconColors = {
  blue: "bg-blue-50 text-blue-600",
  emerald: "bg-emerald-50 text-emerald-600",
  violet: "bg-violet-50 text-violet-600",
  cyan: "bg-cyan-50 text-cyan-700",
  indigo: "bg-indigo-50 text-indigo-600",
  amber: "bg-amber-50 text-amber-600",
  green: "bg-green-50 text-green-600",
  rose: "bg-rose-50 text-rose-600",
  slate: "bg-slate-100 text-slate-600"
}

const cards = [
  ["totalJobOpenings", "Total Job Openings", BriefcaseBusiness, "blue"],
  ["activeJobOpenings", "Active Openings", BriefcaseBusiness, "emerald"],
  ["totalCandidates", "Total Candidates", UserRound, "violet"],
  ["shortlistedCandidates", "Shortlisted", UserRoundCheck, "cyan"],
  ["interviewsScheduled", "Interviews Scheduled", CalendarCheck2, "indigo"],
  ["offersReleased", "Offers Released", FileCheck2, "amber"],
  ["hiredCandidates", "Hired", UserCheck, "green"],
  ["rejectedCandidates", "Rejected", UserRoundX, "rose"],
  ["averageHiringTimeDays", "Average Hiring Time", Clock3, "slate"]
]

function StatCard({ title, value, Icon, color }) {
  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${iconColors[color]}`}>
        {createElement(Icon, { size: 19 })}
      </div>
      <p className="text-xs font-medium text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">
        {value ?? 0}
        {title === "Average Hiring Time" ? <span className="ml-1 text-xs font-medium text-slate-400">days</span> : null}
      </p>
    </article>
  )
}

function ChartCard({ title, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-slate-100 bg-white p-5 shadow-sm ${className}`}>
      <h3 className="mb-4 text-sm font-bold text-slate-800">{title}</h3>
      {children}
    </section>
  )
}

export default function RecruitmentOverview({ data, loading }) {
  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(([, title]) => <div key={title} className="h-28 animate-pulse rounded-2xl bg-slate-100" />)}
        </div>
        <div className="grid gap-5 xl:grid-cols-2">
          {[1, 2, 3, 4].map((item) => <div key={item} className="h-72 animate-pulse rounded-2xl bg-slate-100" />)}
        </div>
      </div>
    )
  }

  if (!data) return <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">Recruitment analytics are unavailable.</div>

  const statCards = cards.map(([key, title, Icon, color]) => [title, data.stats[key], Icon, color])

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map(([title, value, Icon, color]) => (
          <StatCard key={title} title={title} value={value} Icon={Icon} color={color} />
        ))}
        <article className="rounded-2xl border border-blue-100 bg-blue-50 p-4 shadow-sm">
          <p className="text-xs font-semibold text-blue-700">Recruitment Conversion Rate</p>
          <p className="mt-2 text-3xl font-bold text-blue-900">{data.stats.conversionRate ?? 0}<span className="ml-1 text-lg">%</span></p>
          <p className="mt-1 text-xs text-blue-700/70">Hires as a share of current applications</p>
        </article>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartCard title="Recruitment Funnel">
          <ResponsiveContainer width="100%" height={280}>
            <FunnelChart>
              <Tooltip />
              <Funnel dataKey="candidates" data={data.funnel} isAnimationActive>
                <LabelList position="right" fill="#334155" stroke="none" dataKey="stage" fontSize={11} />
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Monthly Hiring Trends">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.monthlyHiring} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="applications" name="Applications" fill="#93c5fd" radius={[5, 5, 0, 0]} />
              <Bar dataKey="hired" name="Hired" fill="#2563eb" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Department-wise Job Openings">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.departments} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
              <YAxis dataKey="department" type="category" width={95} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="openings" name="Openings" fill="#2563eb" radius={[0, 5, 5, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Candidate Source Distribution">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={data.candidateSources} dataKey="candidates" nameKey="source" cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={3}>
                {data.candidateSources.map((item, index) => <Cell key={item.source} fill={colors[index % colors.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            {data.candidateSources.map((item, index) => (
              <span key={item.source} className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <i className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
                {item.source} ({item.candidates})
              </span>
            ))}
          </div>
        </ChartCard>

        <ChartCard title="Interview Status Distribution" className="xl:col-span-2">
          <div className="grid items-center gap-5 md:grid-cols-[1fr_1fr]">
            <ResponsiveContainer width="100%" height={245}>
              <PieChart>
                <Pie data={data.interviewStatuses} dataKey="interviews" nameKey="status" cx="50%" cy="50%" outerRadius={88} label>
                  {data.interviewStatuses.map((item, index) => <Cell key={item.status} fill={colors[index + 1]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3">
              {data.interviewStatuses.map((item, index) => (
                <div key={item.status} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                  <span className="flex items-center gap-2 text-sm text-slate-600">
                    <i className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors[index + 1] }} />
                    {item.status}
                  </span>
                  <strong className="text-sm text-slate-900">{item.interviews}</strong>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>
      </div>
    </div>
  )
}
