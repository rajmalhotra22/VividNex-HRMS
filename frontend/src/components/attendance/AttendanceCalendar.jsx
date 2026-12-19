import { CalendarDays } from "lucide-react"

function AttendanceCalendar({
  attendance,
  month,
  darkMode,
  today
}) {

  const [year, monthNumber] = month
    .split("-")
    .map(Number)

  const totalDays = new Date(
    year,
    monthNumber,
    0
  ).getDate()

  const firstDay = new Date(
    year,
    monthNumber - 1,
    1
  ).getDay()

  const monthName = new Date(
    year,
    monthNumber - 1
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

  const statusColors = {
    Present: "bg-emerald-100 text-emerald-700",
    Absent: "bg-red-100 text-red-700",
    "Half Day": "bg-orange-100 text-orange-700",
    "On Leave": "bg-purple-100 text-purple-700",
    Working: "bg-blue-100 text-blue-700",
    "On Break": "bg-yellow-100 text-yellow-700"
  }

  const attendanceMap = new Map(
    attendance.map((record) => [
      record.date,
      record
    ])
  )

  return (

    <div className={`
      rounded-3xl border shadow-sm p-5 md:p-7
      ${darkMode
        ? "bg-[#152238] border-slate-700"
        : "bg-white border-slate-100"
      }
    `}>

      <div className="flex items-center gap-3 mb-7">

        <div className="p-3 rounded-xl bg-blue-100">

          <CalendarDays
            size={23}
            className="text-blue-600"
          />

        </div>

        <div>

          <h2 className="font-bold text-lg">
            Attendance Calendar
          </h2>

          <p className="text-sm text-slate-400">
            {monthName}
          </p>

        </div>

      </div>

      {/* Week Days */}

      <div className="grid grid-cols-7 gap-2 mb-3">

        {days.map((day) => (

          <div
            key={day}
            className="text-center text-xs md:text-sm text-slate-400 font-semibold"
          >

            {day}

          </div>

        ))}

      </div>

      {/* Calendar Dates */}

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

          const date = `${month}-${String(day).padStart(2, "0")}`

          const record = attendanceMap.get(date)

          const isToday = date === today

          const isFuture = date > today

          const status = record?.status

          const color =
            statusColors[status] ||
            (darkMode
              ? "bg-slate-800 text-slate-400"
              : "bg-slate-50 text-slate-500")

          return (

            <div
              key={date}
              title={
                status ||
                (isFuture ? "Upcoming" : "Not Marked")
              }
              className={`
                relative h-12 md:h-20 rounded-xl
                flex flex-col items-center justify-center
                transition-all hover:scale-105
                ${color}
                ${isToday
                  ? "ring-2 ring-blue-500"
                  : ""
                }
                ${isFuture ? "opacity-50" : ""}
              `}
            >

              <span className="font-semibold text-sm md:text-base">

                {day}

              </span>

              {status && (

                <span className="hidden md:block text-[10px] mt-1 font-medium">

                  {status}

                </span>

              )}

              {record?.isLate && (

                <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-orange-500"
                  title="Late arrival"
                />

              )}

            </div>

          )
        })}

      </div>

      {/* Legend */}

      <div className="mt-7 flex flex-wrap gap-3">

        {Object.entries(statusColors).map(
          ([status, color]) => (

            <span
              key={status}
              className={`text-xs px-3 py-1.5 rounded-full font-medium ${color}`}
            >

              {status}

            </span>

          )
        )}

        <span className="bg-slate-100 text-slate-500 text-xs px-3 py-1.5 rounded-full">

          Not Marked

        </span>

      </div>

    </div>

  )
}

export default AttendanceCalendar