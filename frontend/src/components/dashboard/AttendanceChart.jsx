import {
  useState,
  useEffect
} from "react"

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts"

import {
  CalendarCheck
} from "lucide-react"

import api from "../../services/api"

function AttendanceChart({ darkMode }) {

  const [range, setRange] = useState("7")

  const [data, setData] = useState([])

  const [error, setError] = useState(false)

  useEffect(() => {

    let cancelled = false

    async function fetchChart() {

      try {

        const response = await api.get(
          "/attendance/analytics",
          {
            params: { range }
          }
        )

        if (!cancelled) {

          setData(response.data.data)
          setError(false)

        }

      } catch {

        if (!cancelled) {
          setError(true)
        }

      }
    }

    fetchChart()

    const timer = setInterval(
      fetchChart,
      60000
    )

    return () => {

      cancelled = true
      clearInterval(timer)

    }

  }, [range])

  return (

    <div className={`
      rounded-3xl border p-6 shadow-sm min-w-0
      ${darkMode
        ? "bg-[#152238] border-slate-700"
        : "bg-white border-slate-100"
      }
    `}>

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="bg-blue-100 p-3 rounded-xl">

            <CalendarCheck
              size={23}
              className="text-blue-600"
            />

          </div>

          <div>

            <h2 className="text-lg font-bold">
              Attendance Overview
            </h2>

            <p className="text-xs text-slate-400">
              Recorded employee attendance
            </p>

          </div>

        </div>

        <select
          value={range}
          onChange={(e) => {
            setData([])
            setRange(e.target.value)
          }}
          className={`
            text-sm border px-4 py-2 rounded-xl
            ${darkMode
              ? "bg-slate-800 border-slate-700"
              : "bg-slate-50 border-slate-200"
            }
          `}
        >

          <option value="7">Last 7 Days</option>
          <option value="30">Last 30 Days</option>

        </select>

      </div>

      <div className="flex flex-wrap gap-5 mt-6 mb-6 text-xs">

        <div className="flex gap-2 items-center">
          <span className="w-3 h-3 bg-blue-600 rounded-full" />
          Present
        </div>

        <div className="flex gap-2 items-center">
          <span className="w-3 h-3 bg-red-500 rounded-full" />
          Absent
        </div>

        <div className="flex gap-2 items-center">
          <span className="w-3 h-3 bg-orange-400 rounded-full" />
          Late
        </div>

        <div className="flex gap-2 items-center">
          <span className="w-3 h-3 bg-purple-500 rounded-full" />
          Half Day
        </div>

      </div>

      {error ? (

        <div className="h-72 flex items-center justify-center text-slate-400">

          Unable to load attendance data

        </div>

      ) : (

        <div className="h-[290px] w-full">

          <ResponsiveContainer width="100%" height="100%">

            <AreaChart
              data={data}
              margin={{
                top: 10,
                right: 15,
                left: -20,
                bottom: 0
              }}
            >

              <defs>

                <linearGradient
                  id="realAttendance"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >

                  <stop
                    offset="0%"
                    stopColor="#2563EB"
                    stopOpacity={0.4}
                  />

                  <stop
                    offset="100%"
                    stopColor="#2563EB"
                    stopOpacity={0.02}
                  />

                </linearGradient>

              </defs>

              <CartesianGrid
                vertical={false}
                strokeDasharray="4 4"
                stroke={darkMode ? "#334155" : "#E2E8F0"}
              />

              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                minTickGap={20}
                tick={{
                  fill: "#94A3B8",
                  fontSize: 11
                }}
              />

              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: "#94A3B8",
                  fontSize: 12
                }}
              />

              <Tooltip
                contentStyle={{
                  background: darkMode
                    ? "#1E293B"
                    : "#FFFFFF",
                  border: "none",
                  borderRadius: "15px",
                  boxShadow:
                    "0 10px 30px rgba(0,0,0,0.12)"
                }}
              />

              <Area
                type="monotone"
                dataKey="present"
                name="Present"
                stroke="#2563EB"
                strokeWidth={3}
                fill="url(#realAttendance)"
                activeDot={{ r: 6 }}
                animationDuration={1000}
              />

              <Area
                type="monotone"
                dataKey="absent"
                name="Absent"
                stroke="#EF4444"
                strokeWidth={2.5}
                fill="none"
              />

              <Area
                type="monotone"
                dataKey="late"
                name="Late"
                stroke="#F59E0B"
                strokeWidth={2.5}
                fill="none"
                strokeDasharray="5 5"
              />

              <Area
                type="monotone"
                dataKey="halfDay"
                name="Half Day"
                stroke="#8B5CF6"
                strokeWidth={2}
                fill="none"
              />

            </AreaChart>

          </ResponsiveContainer>

        </div>

      )}

      <p className="text-xs text-slate-400 mt-3">

        Refreshes every 60 seconds • Unmarked days excluded
        from absence counts

      </p>

    </div>

  )
}

export default AttendanceChart