import { motion } from "framer-motion"

import {
  CalendarDays,
  ClipboardCheck
} from "lucide-react"

function LeaveAnalytics({
  darkMode,
  leaveStats,
  setActiveMenu
}) {

  const leaveTypes = [
    {
      name: "Casual Leave",
      color: "#2563EB"
    },
    {
      name: "Sick Leave",
      color: "#EF4444"
    },
    {
      name: "Paid Leave",
      color: "#10B981"
    }
  ]

  const totalDays = leaveStats?.totalDays || 0

  return (

    <div className={`
      rounded-3xl border shadow-sm p-6
      ${darkMode
        ? "bg-[#152238] border-slate-700"
        : "bg-white border-slate-100"
      }
    `}>

      <div className="flex items-center gap-3">

        <div className="p-3 bg-orange-100 rounded-xl">

          <CalendarDays
            size={23}
            className="text-orange-600"
          />

        </div>

        <div>

          <h2 className="text-lg font-bold">
            Leave Analytics
          </h2>

          <p className="text-xs text-slate-400">
            Approved leave days this month
          </p>

        </div>

      </div>

      {!leaveStats ? (

        <p className="text-slate-400 text-center py-16">

          Leave statistics unavailable

        </p>

      ) : (

        <>

          <div className="grid grid-cols-2 gap-4 mt-6">

            <div className="bg-blue-100 text-blue-800 p-4 rounded-2xl">

              <p className="text-xs">
                On Leave Today
              </p>

              <h2 className="text-2xl font-bold mt-2">

                {leaveStats.onLeaveToday}

              </h2>

            </div>

            <div className="bg-orange-100 text-orange-800 p-4 rounded-2xl">

              <p className="text-xs">
                Pending Requests
              </p>

              <h2 className="text-2xl font-bold mt-2">

                {leaveStats.pendingRequests}

              </h2>

            </div>

          </div>

          <div className="space-y-5 mt-7">

            {leaveTypes.map((item) => {

              const record =
                leaveStats.distribution.find(
                  (leave) => leave._id === item.name
                )

              const days = record?.days || 0

              const percentage = totalDays
                ? Math.round((days / totalDays) * 100)
                : 0

              return (

                <div key={item.name}>

                  <div className="flex justify-between mb-2 gap-3">

                    <span className="text-sm font-medium">

                      {item.name}

                    </span>

                    <span
                      style={{ color: item.color }}
                      className="text-sm font-semibold"
                    >

                      {days} Days · {percentage}%

                    </span>

                  </div>

                  <div className={`
                    h-2.5 rounded-full overflow-hidden
                    ${darkMode
                      ? "bg-slate-700"
                      : "bg-slate-100"
                    }
                  `}>

                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${percentage}%`
                      }}
                      transition={{ duration: 1 }}
                      className="h-full rounded-full"
                      style={{
                        backgroundColor: item.color
                      }}
                    />

                  </div>

                </div>

              )
            })}

          </div>

          <button
            onClick={() =>
              setActiveMenu("Leave Management")
            }
            className="mt-6 w-full flex justify-center items-center gap-2 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-xl py-3 font-semibold text-sm"
          >

            <ClipboardCheck size={18} />

            Manage Leaves

          </button>

        </>

      )}

    </div>

  )
}

export default LeaveAnalytics