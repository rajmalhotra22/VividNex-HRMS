import {
  History,
  Download,
  Clock
} from "lucide-react"

import toast from "react-hot-toast"

function formatTime(value) {

  if (!value) return "--"

  return new Date(value).toLocaleTimeString(
    "en-IN",
    {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata"
    }
  )
}

function formatHours(seconds = 0) {

  const hours = Math.floor(seconds / 3600)

  const minutes = Math.floor(
    (seconds % 3600) / 60
  )

  return `${hours}h ${minutes}m`
}

function AttendanceHistory({
  attendance,
  month,
  darkMode
}) {

  const statusColors = {
    Present: "bg-green-100 text-green-700",
    Absent: "bg-red-100 text-red-700",
    "Half Day": "bg-orange-100 text-orange-700",
    Working: "bg-blue-100 text-blue-700",
    "On Break": "bg-yellow-100 text-yellow-700",
    "On Leave": "bg-purple-100 text-purple-700"
  }

  function downloadCSV() {

    if (!attendance.length) {

      toast.error("No attendance records available")

      return
    }

    const rows = [
      [
        "Date",
        "Check In",
        "Check Out",
        "Working Hours",
        "Break Time",
        "Late Minutes",
        "Status"
      ],

      ...attendance.map((record) => [
        record.date,
        formatTime(record.checkIn),
        formatTime(record.checkOut),
        record.isOpen
          ? "In Progress"
          : formatHours(record.workingSeconds),
        formatHours(record.breakSeconds),
        record.lateMinutes || 0,
        record.status
      ])
    ]

    const csv = rows.map((row) =>

      row.map((value) =>
        `"${String(value).replaceAll('"', '""')}"`
      ).join(",")

    ).join("\r\n")

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    )

    const url = URL.createObjectURL(blob)

    const link = document.createElement("a")

    link.href = url

    link.download = `Attendance-${month}.csv`

    document.body.appendChild(link)

    link.click()

    link.remove()

    setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)

    toast.success("Attendance report downloaded")
  }

  return (

    <div className={`
      rounded-3xl border shadow-sm overflow-hidden
      ${darkMode
        ? "bg-[#152238] border-slate-700"
        : "bg-white border-slate-100"
      }
    `}>

      <div className="flex flex-wrap items-center justify-between p-6 gap-4">

        <div className="flex items-center gap-3">

          <div className="p-3 bg-purple-100 rounded-xl">

            <History
              size={23}
              className="text-purple-600"
            />

          </div>

          <div>

            <h2 className="font-bold text-lg">
              Attendance History
            </h2>

            <p className="text-xs text-slate-400 mt-1">

              {attendance.length} Records

            </p>

          </div>

        </div>

        <button
          onClick={downloadCSV}
          className="flex gap-2 items-center bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-xl text-sm font-semibold"
        >

          <Download size={18} />

          Export CSV

        </button>

      </div>

      {attendance.length === 0 ? (

        <div className="py-16 flex flex-col items-center">

          <Clock
            size={50}
            className="text-slate-300"
          />

          <p className="text-slate-400 mt-4">
            No attendance records found
          </p>

        </div>

      ) : (

        <div className="overflow-x-auto">

          <table className="w-full whitespace-nowrap text-left">

            <thead className={`
              text-xs uppercase tracking-wide
              ${darkMode
                ? "bg-slate-800 text-slate-300"
                : "bg-slate-50 text-slate-500"
              }
            `}>

              <tr>

                <th className="p-5">Date</th>
                <th className="p-5">Check In</th>
                <th className="p-5">Check Out</th>
                <th className="p-5">Work Hours</th>
                <th className="p-5">Break</th>
                <th className="p-5">Arrival</th>
                <th className="p-5">Status</th>

              </tr>

            </thead>

            <tbody>

              {attendance.map((record) => (

                <tr
                  key={record._id}
                  className={`
                    border-b text-sm
                    ${darkMode
                      ? "border-slate-700"
                      : "border-slate-100"
                    }
                  `}
                >

                  <td className="p-5 font-medium">

                    {new Date(
                      `${record.date}T00:00:00+05:30`
                    ).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Asia/Kolkata"
                    })}

                  </td>

                  <td className="p-5 text-emerald-500 font-semibold">

                    {formatTime(record.checkIn)}

                  </td>

                  <td className="p-5 text-red-500 font-semibold">

                    {formatTime(record.checkOut)}

                  </td>

                  <td className="p-5 font-semibold">

                    {record.isOpen
                      ? "In Progress"
                      : formatHours(record.workingSeconds)}

                  </td>

                  <td className="p-5">

                    {formatHours(record.breakSeconds)}

                  </td>

                  <td className="p-5">

                    {record.isLate ? (

                      <span className="text-orange-500">

                        {record.lateMinutes} min late

                      </span>

                    ) : (

                      <span className="text-green-500">

                        On Time

                      </span>

                    )}

                  </td>

                  <td className="p-5">

                    <span className={`
                      px-3 py-1.5 rounded-full
                      text-xs font-semibold
                      ${statusColors[record.status] ||
                        "bg-slate-100 text-slate-600"}
                    `}>

                      {record.status}

                    </span>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

    </div>

  )
}

export default AttendanceHistory