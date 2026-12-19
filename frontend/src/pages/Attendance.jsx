import Corrections from "../components/attendance/Corrections"
import {
  useState,
  useEffect,
  useCallback
} from "react"

import {
  CalendarCheck,
  Users,
  RefreshCw
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../services/api"

import AttendanceClock from "../components/attendance/AttendanceClock"

import AttendanceStats from "../components/attendance/AttendanceStats"

import AttendanceCalendar from "../components/attendance/AttendanceCalendar"

import AttendanceHistory from "../components/attendance/AttendanceHistory"

import TeamAttendance from "../components/attendance/TeamAttendance"

function Attendance({ user, darkMode }) {

  const [activeTab, setActiveTab] =
    useState("My Attendance")

  const [todayData, setTodayData] = useState(null)

  const [today, setToday] = useState("")

  const [month, setMonth] = useState("")

  const [attendance, setAttendance] = useState([])

  const [summary, setSummary] = useState(null)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState(false)

  const [serverOffset, setServerOffset] = useState(0)

  const [refresh, setRefresh] = useState(0)

  const canViewTeam = [
    "Admin",
    "HR"
  ].includes(user.role)

  const fetchToday = useCallback(async () => {

    try {

      const response = await api.get(
        "/attendance/today"
      )

      const data = response.data

      setTodayData(data.attendance)

      setToday(data.today)

      setServerOffset(
        new Date(data.serverTime).getTime() - Date.now()
      )

      setMonth((previous) =>
        previous || data.today.slice(0, 7)
      )

      setError(false)

    } catch (error) {

      setError(true)

      toast.error(
        error.response?.data?.message ||
        "Unable to load attendance"
      )

    } finally {

      setLoading(false)

    }

  }, [])

  useEffect(() => {

    fetchToday()

    const timer = setInterval(() => {

      fetchToday()

      setRefresh((prev) => prev + 1)

    }, 60000)

    return () => clearInterval(timer)

  }, [fetchToday])

  useEffect(() => {

    if (!month) return

    let cancelled = false

    async function fetchHistory() {

      try {

        const response = await api.get(
          "/attendance/my",
          {
            params: { month }
          }
        )

        if (!cancelled) {

          setAttendance(response.data.attendance)

          setSummary(response.data.summary)

        }

      } catch (error) {

        if (!cancelled) {

          setAttendance([])
          setSummary(null)

          toast.error(
            error.response?.data?.message ||
            "Unable to load attendance history"
          )

        }

      }
    }

    fetchHistory()

    return () => {
      cancelled = true
    }

  }, [month, refresh])

  async function refreshAttendance() {

    await fetchToday()

    setRefresh((prev) => prev + 1)

  }

  if (loading) {

    return (

      <div className="flex justify-center items-center min-h-96">

        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />

      </div>

    )
  }

  if (error) {

    return (

      <div className="flex flex-col items-center justify-center min-h-96">

        <h2 className="font-bold text-xl">
          Unable to load attendance
        </h2>

        <button
          onClick={refreshAttendance}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl mt-5"
        >
          Try Again
        </button>

      </div>

    )
  }

  return (

    <div className="space-y-6">

      {/* Heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-2xl font-bold">
            Attendance Management
          </h1>

          <p className="text-slate-400 text-sm mt-2">
            Track your working hours and attendance.
          </p>

        </div>

        <button
          onClick={refreshAttendance}
          className="flex items-center gap-2 bg-blue-100 text-blue-700 rounded-xl px-4 py-3 font-semibold text-sm"
        >

          <RefreshCw size={17} />

          Refresh

        </button>

      </div>

      <Corrections user={user} attendance={attendance} refresh={refreshAttendance}/>
      {/* Tabs */}

      <div className={`
        flex flex-wrap p-1.5 rounded-2xl w-fit gap-2
        ${darkMode ? "bg-slate-800" : "bg-white"}
      `}>

        <button
          onClick={() =>
            setActiveTab("My Attendance")
          }
          className={`
            flex gap-2 items-center rounded-xl
            px-5 py-3 font-semibold text-sm
            ${activeTab === "My Attendance"
              ? "bg-blue-600 text-white shadow-md"
              : "text-slate-400"
            }
          `}
        >

          <CalendarCheck size={18} />

          My Attendance

        </button>

        {canViewTeam && (

          <button
            onClick={() =>
              setActiveTab("Team Attendance")
            }
            className={`
              flex gap-2 items-center rounded-xl
              px-5 py-3 font-semibold text-sm
              ${activeTab === "Team Attendance"
                ? "bg-blue-600 text-white shadow-md"
                : "text-slate-400"
              }
            `}
          >

            <Users size={18} />

            Team Attendance

          </button>

        )}

      </div>

      {activeTab === "My Attendance" ? (

        <>

          <AttendanceClock
            attendance={todayData}
            onRefresh={refreshAttendance}
            serverOffset={serverOffset}
          />

          <div className="flex flex-wrap justify-between items-center gap-4">

            <h2 className="text-xl font-bold">
              Monthly Overview
            </h2>

            <input
              type="month"
              value={month}
              max={today.slice(0, 7)}
              onChange={(e) => {

                if (e.target.value) {

                  setAttendance([])
                  setSummary(null)
                  setMonth(e.target.value)

                }

              }}
              className={`
                px-4 py-3 rounded-xl border text-sm
                ${darkMode
                  ? "bg-slate-800 border-slate-700 text-white"
                  : "bg-white border-slate-200 text-slate-800"
                }
              `}
            />

          </div>

          {summary && (

            <AttendanceStats
              summary={summary}
              darkMode={darkMode}
            />

          )}

          <AttendanceCalendar
            attendance={attendance}
            month={month}
            today={today}
            darkMode={darkMode}
          />

          <AttendanceHistory
            attendance={attendance}
            month={month}
            darkMode={darkMode}
          />

        </>

      ) : canViewTeam ? (

        <TeamAttendance
          darkMode={darkMode}
          today={today}
        />

      ) : null}

    </div>

  )
}

export default Attendance