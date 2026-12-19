import { useState } from "react"

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight
} from "lucide-react"

function LeaveCalendar({
  leaves,
  darkMode,
  today,
  year
}) {

  const [month, setMonth] = useState(
    Number(today.slice(5, 7)) - 1
  )

  const firstDay = new Date(
    year,
    month,
    1
  ).getDay()

  const totalDays = new Date(
    year,
    month + 1,
    0
  ).getDate()

  const monthName = new Date(
    year,
    month,
    1
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  })

  const days = [
    "Sun",
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat"
  ]

  const leaveColors = {
    Approved: "bg-green-100 text-green-700",

    Pending: "bg-amber-100 text-amber-700",

    "Manager Approved": "bg-blue-100 text-blue-700"
  }

  const leaveMap = new Map()

  leaves.forEach((leave) => {

    if (
      ["Approved", "Pending", "Manager Approved"]
        .includes(leave.status)
    ) {

      leave.workingDates.forEach((date) => {

        leaveMap.set(date, leave)

      })

    }

  })

  return (

    <div className={`
      rounded-3xl border p-5 md:p-7 shadow-sm
      ${darkMode
        ? "bg-[#152238] border-slate-700"
        : "bg-white border-slate-100"
      }
    `}>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-7">

        <div className="flex items-center gap-3">

          <div className="bg-purple-100 p-3 rounded-xl">

            <CalendarDays
              size={23}
              className="text-purple-600"
            />

          </div>

          <h2 className="text-lg font-bold">

            {monthName}

          </h2>

        </div>

        <div className="flex gap-3">

          <button
            disabled={month === 0}
            onClick={() => setMonth(month - 1)}
            aria-label="Previous month"
            className="p-2 bg-blue-100 text-blue-600 rounded-xl disabled:opacity-30"
          >

            <ChevronLeft size={20} />

          </button>

          <button
            disabled={month === 11}
            onClick={() => setMonth(month + 1)}
            aria-label="Next month"
            className="p-2 bg-blue-100 text-blue-600 rounded-xl disabled:opacity-30"
          >

            <ChevronRight size={20} />

          </button>

        </div>

      </div>

      <div className="grid grid-cols-7 gap-2 mb-3">

        {days.map((day) => (

          <div
            key={day}
            className="text-center text-xs font-semibold text-slate-400"
          >

            {day}

          </div>

        ))}

      </div>

      <div className="grid grid-cols-7 gap-2">

        {Array.from({
          length: firstDay
        }).map((_, index) => (

          <div key={`empty-${index}`} />

        ))}

        {Array.from({
          length: totalDays
        }).map((_, index) => {

          const day = index + 1

          const date =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`

          const leave = leaveMap.get(date)

          const weekDay = new Date(
            year,
            month,
            day
          ).getDay()

          const weekend =
            weekDay === 0 || weekDay === 6

          return (

            <div
              key={date}
              title={
                leave
                  ? `${leave.leaveType} - ${leave.status}`
                  : weekend
                  ? "Weekend"
                  : date
              }
              className={`
                min-h-12 md:min-h-24 rounded-xl
                flex flex-col items-center justify-center
                ${leave
                  ? leaveColors[leave.status]
                  : darkMode
                  ? "bg-slate-800"
                  : "bg-slate-50"
                }
                ${weekend && !leave ? "opacity-50" : ""}
                ${date === today
                  ? "ring-2 ring-blue-500"
                  : ""
                }
              `}
            >

              <span className="font-semibold text-sm">

                {day}

              </span>

              {leave && (

                <span className="hidden md:block text-[10px] mt-1 text-center">

                  {leave.leaveType}

                </span>

              )}

            </div>

          )
        })}

      </div>

      <div className="flex flex-wrap gap-3 mt-6">

        {Object.entries(leaveColors).map(
          ([status, color]) => (

            <span
              key={status}
              className={`px-3 py-1 rounded-full text-xs ${color}`}
            >

              {status}

            </span>

          )
        )}

      </div>

    </div>

  )
}

export default LeaveCalendar