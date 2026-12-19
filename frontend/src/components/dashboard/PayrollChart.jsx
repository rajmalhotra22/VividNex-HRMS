import { useEffect, useState } from "react"

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip
} from "recharts"

import { Wallet } from "lucide-react"

import api from "../../services/api"
import { formatMoney } from "../../utils/payrollUtils"

function PayrollChart({ darkMode, payrollStats }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (payrollStats) return

    let active = true

    async function loadChart() {
      try {
        setError(false)

        const response = await api.get("/payroll/analytics")

        if (active) setData(response.data)
      } catch {
        if (active) setError(true)
      }
    }

    loadChart()

    return () => {
      active = false
    }
  }, [payrollStats, retry])

  const analytics = payrollStats || data

  return (
    <div
      className={`rounded-3xl border p-6 shadow-sm min-w-0
      ${
        darkMode
          ? "bg-[#152238] border-slate-700 text-white"
          : "bg-white border-slate-100 text-slate-800"
      }`}
    >
      <div className="flex flex-wrap justify-between gap-4 mb-6">
        <div className="flex gap-3 items-center">
          <div className="bg-emerald-100 text-emerald-600 p-3 rounded-2xl">
            <Wallet size={23} />
          </div>

          <div>
            <h3 className="font-bold">Payroll Overview</h3>

            <p className="text-xs opacity-60">Last six months</p>
          </div>
        </div>

        <div>
          <h2 className="font-bold text-xl">
            {analytics
              ? formatMoney(analytics.monthlyExpenses)
              : "—"}
          </h2>

          <p className="text-xs opacity-60">This month</p>
        </div>
      </div>

      {error && !analytics ? (
        <button
          onClick={() => setRetry((value) => value + 1)}
          className="text-blue-500 py-10"
        >
          Unable to load payroll. Retry
        </button>
      ) : !analytics ? (
        <p className="py-12 text-center">Loading graph...</p>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={analytics.data || []}>
              <defs>
                <linearGradient id="salaryBlue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity={0.02} />
                </linearGradient>

                <linearGradient id="salaryGreen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#10B981" stopOpacity={0.02} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke={darkMode ? "#334155" : "#E2E8F0"}
              />

              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94A3B8", fontSize: 12 }}
              />

              <YAxis
                width={70}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94A3B8", fontSize: 11 }}
                tickFormatter={(value) =>
                  new Intl.NumberFormat("en-IN", {
                    notation: "compact",
                    maximumFractionDigits: 1
                  }).format(value)
                }
              />

              <Tooltip
                formatter={(value) => formatMoney(value)}
                contentStyle={{
                  background: darkMode ? "#152238" : "#FFFFFF",
                  borderRadius: "16px",
                  border: "1px solid #94A3B8",
                  color: darkMode ? "#FFFFFF" : "#0F172A"
                }}
              />

              <Area
                type="monotone"
                dataKey="salary"
                name="Net Payroll"
                stroke="#2563EB"
                strokeWidth={3}
                fill="url(#salaryBlue)"
              />

              <Area
                type="monotone"
                dataKey="paid"
                name="Paid Amount"
                stroke="#10B981"
                strokeWidth={3}
                fill="url(#salaryGreen)"
              />
            </AreaChart>
          </ResponsiveContainer>

          <div className="flex flex-wrap justify-center gap-6 mt-4 text-xs">
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-600" />
              Net Payroll
            </span>

            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              Paid Amount
            </span>
          </div>
        </>
      )}
    </div>
  )
}

export default PayrollChart