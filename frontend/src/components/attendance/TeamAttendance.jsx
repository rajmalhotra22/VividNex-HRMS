import {
  useState,
  useEffect
} from "react"

import {
  Users,
  Search,
  RefreshCw
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../../services/api"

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

function TeamAttendance({ darkMode, today }) {

  const [date, setDate] = useState(today)

  const [records, setRecords] = useState([])

  const [summary, setSummary] = useState(null)

  const [search, setSearch] = useState("")

  const [loading, setLoading] = useState(true)

  const [refresh, setRefresh] = useState(0)

  useEffect(() => {

    if (!date) return

    let cancelled = false

    async function fetchAttendance() {

      try {

        const response = await api.get(
          "/attendance/team",
          {
            params: { date }
          }
        )

        if (!cancelled) {

          setRecords(response.data.attendance)

          setSummary(response.data.summary)

        }

      } catch (error) {

        if (!cancelled) {

          setRecords([])
          setSummary(null)

          toast.error(
            error.response?.data?.message ||
            "Unable to load team attendance"
          )

        }

      } finally {

        if (!cancelled) {
          setLoading(false)
        }

      }
    }

    fetchAttendance()

    const timer = setInterval(
      fetchAttendance,
      60000
    )

    return () => {

      cancelled = true

      clearInterval(timer)

    }

  }, [date, refresh])

  const cards = [
    {
      title: "Total",
      value: summary?.total,
      color: "text-blue-500"
    },
    {
      title: "Present",
      value: summary?.present,
      color: "text-green-500"
    },
    {
      title: "Absent",
      value: summary?.absent,
      color: "text-red-500"
    },
    {
      title: "Late",
      value: summary?.late,
      color: "text-orange-500"
    },
    {
      title: "Half Day",
      value: summary?.halfDay,
      color: "text-purple-500"
    },
    {
      title: "On Leave",
      value: summary?.onLeave,
      color: "text-cyan-500"
    },
    {
      title: "Not Marked",
      value: summary?.notMarked,
      color: "text-slate-400"
    }
  ]

  const statusColors = {
    Present: "bg-emerald-100 text-emerald-700",
    Working: "bg-blue-100 text-blue-700",
    Absent: "bg-red-100 text-red-700",
    "Half Day": "bg-orange-100 text-orange-700",
    "On Leave": "bg-purple-100 text-purple-700",
    "On Break": "bg-yellow-100 text-yellow-700",
    "Not Marked": "bg-slate-100 text-slate-500"
  }

  const filteredRecords = records.filter((record) => {

    const employee = record.employee

    return `${employee.name} ${employee.employeeId} ${employee.department}`
      .toLowerCase()
      .includes(search.toLowerCase())

  })

  const cardClass = darkMode
    ? "bg-[#152238] border-slate-700"
    : "bg-white border-slate-100"

  return (

    <div className="space-y-6">

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div className="flex items-center gap-3">

          <Users size={26} className="text-blue-500" />

          <h2 className="text-xl font-bold">
            Team Attendance
          </h2>

        </div>

        <div className="flex gap-3">

          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => {

              if (e.target.value) {
                setLoading(true)
                setDate(e.target.value)
              }

            }}
            className={`rounded-xl px-4 py-3 border text-sm ${cardClass}`}
          />

          <button
            onClick={() =>
              setRefresh((prev) => prev + 1)
            }
            aria-label="Refresh attendance"
            className="p-3 rounded-xl bg-blue-100 text-blue-600"
          >

            <RefreshCw size={20} />

          </button>

        </div>

      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-4">

        {cards.map((item) => (

          <div
            key={item.title}
            className={`p-5 border rounded-2xl shadow-sm ${cardClass}`}
          >

            <p className="text-xs text-slate-400">

              {item.title}

            </p>

            <h2 className={`text-2xl font-bold mt-2 ${item.color}`}>

              {loading ? "—" : item.value ?? "—"}

            </h2>

          </div>

        ))}

      </div>

      <div className={`border rounded-3xl overflow-hidden ${cardClass}`}>

        <div className="p-5">

          <div className="relative max-w-md">

            <Search
              size={18}
              className="absolute top-3.5 left-4 text-slate-400"
            />

            <input
              placeholder="Search employee or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full py-3 pl-11 pr-4 border rounded-xl text-sm ${cardClass}`}
            />

          </div>

        </div>

        {loading ? (

          <div className="flex justify-center py-20">

            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-left whitespace-nowrap">

              <thead className={`
                text-xs uppercase text-slate-400
                ${darkMode ? "bg-slate-800" : "bg-slate-50"}
              `}>

                <tr>

                  <th className="p-5">Employee</th>
                  <th className="p-5">Department</th>
                  <th className="p-5">Check In</th>
                  <th className="p-5">Check Out</th>
                  <th className="p-5">Work Hours</th>
                  <th className="p-5">Late</th>
                  <th className="p-5">Status</th>

                </tr>

              </thead>

              <tbody>

                {filteredRecords.map((record) => (

                  <tr
                    key={record.employee._id}
                    className={`text-sm border-b ${
                      darkMode
                        ? "border-slate-700"
                        : "border-slate-100"
                    }`}
                  >

                    <td className="p-5">

                      <div className="flex gap-3 items-center">

                        {record.employee.profilePhoto ? (

                          <img
                            src={record.employee.profilePhoto}
                            alt={record.employee.name}
                            className="w-10 h-10 rounded-full object-cover"
                          />

                        ) : (

                          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">

                            {record.employee.name.charAt(0)}

                          </div>

                        )}

                        <div>

                          <p className="font-semibold">
                            {record.employee.name}
                          </p>

                          <p className="text-xs text-slate-400">
                            {record.employee.employeeId}
                          </p>

                        </div>

                      </div>

                    </td>

                    <td className="p-5">
                      {record.employee.department || "Unassigned"}
                    </td>

                    <td className="p-5 text-green-500">
                      {formatTime(record.checkIn)}
                    </td>

                    <td className="p-5 text-red-500">
                      {formatTime(record.checkOut)}
                    </td>

                    <td className="p-5">
                      {formatHours(record.workingSeconds)}
                    </td>

                    <td className="p-5">
                      {record.lateMinutes} min
                    </td>

                    <td className="p-5">

                      <span className={`
                        text-xs font-semibold px-3 py-1.5 rounded-full
                        ${statusColors[record.status]}
                      `}>

                        {record.status}

                      </span>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

            {filteredRecords.length === 0 && (

              <p className="text-center text-slate-400 py-10">
                No attendance records found
              </p>

            )}

          </div>

        )}

      </div>

    </div>

  )
}

export default TeamAttendance