import {
  PieChart,
  Pie,
  Tooltip,
  ResponsiveContainer
} from "recharts"

import { Building2 } from "lucide-react"

const colors = [
  "#2563EB",
  "#8B5CF6",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#06B6D4",
  "#EF4444",
  "#6366F1",
  "#14B8A6",
  "#F97316"
]

function DepartmentChart({ darkMode, stats }) {

  const departments = (stats?.departments || []).map(
    (item, index) => ({
      name: item._id,
      value: item.value,
      fill: colors[index % colors.length]
    })
  )

  const assigned = departments.reduce(
    (sum, item) => sum + item.value,
    0
  )

  const unassigned = Math.max(
    0,
    (stats?.totalEmployees || 0) - assigned
  )

  if (unassigned > 0) {

    departments.push({
      name: "Unassigned",
      value: unassigned,
      fill: "#94A3B8"
    })

  }

  return (

    <div className={`
      rounded-3xl p-6 border shadow-sm min-w-0
      ${darkMode
        ? "bg-[#152238] border-slate-700"
        : "bg-white border-slate-100"
      }
    `}>

      <div className="flex items-center gap-3">

        <div className="p-3 bg-purple-100 rounded-xl">

          <Building2
            size={22}
            className="text-purple-600"
          />

        </div>

        <div>

          <h2 className="font-bold text-lg">
            Departments
          </h2>

          <p className="text-xs text-slate-400">
            Employee distribution
          </p>

        </div>

      </div>

      {!stats ? (

        <div className="h-64 flex items-center justify-center text-slate-400">

          Statistics unavailable

        </div>

      ) : departments.length === 0 ? (

        <div className="h-64 flex items-center justify-center text-slate-400">

          No employee data available

        </div>

      ) : (

        <>

          <div className="relative h-[245px] mt-3">

            <ResponsiveContainer width="100%" height="100%">

              <PieChart>

                <Pie
                  data={departments}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="66%"
                  outerRadius="90%"
                  paddingAngle={4}
                  cornerRadius={8}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                  animationDuration={1200}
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
                  itemStyle={{
                    color: darkMode
                      ? "#FFFFFF"
                      : "#172B4D"
                  }}
                />

              </PieChart>

            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col justify-center items-center pointer-events-none">

              <h2 className="text-4xl font-bold">

                {stats.totalEmployees}

              </h2>

              <p className="text-xs text-slate-400">

                Employees

              </p>

            </div>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">

            {departments.map((item) => (

              <div
                key={item.name}
                className="flex items-center justify-between gap-2"
              >

                <div className="flex gap-2 items-center">

                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: item.fill }}
                  />

                  <span className="text-xs">
                    {item.name}
                  </span>

                </div>

                <span className="text-sm font-bold">
                  {item.value}
                </span>

              </div>

            ))}

          </div>

        </>

      )}

    </div>

  )
}

export default DepartmentChart