import { useState, useEffect } from "react"

import {
  Clock3,
  LogIn,
  LogOut,
  Coffee,
  Play,
  Timer
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../../services/api"

function formatDuration(seconds) {

  const hours = Math.floor(seconds / 3600)

  const minutes = Math.floor(
    (seconds % 3600) / 60
  )

  const remainingSeconds = Math.floor(seconds % 60)

  return [hours, minutes, remainingSeconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":")
}

function formatTime(date) {

  if (!date) return "--:--"

  return new Date(date).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata"
  })
}

function AttendanceClock({
  attendance,
  onRefresh,
  serverOffset = 0
}) {

  const [now, setNow] = useState(Date.now())

  const [workMode,setMode]=useState("Office")
  const [loading, setLoading] = useState(false)

  useEffect(() => {

    const timer = setInterval(() => {

      setNow(Date.now())

    }, 1000)

    return () => clearInterval(timer)

  }, [])

  const currentTime = now + serverOffset

  const isWorking = attendance?.isOpen

  const onBreak = Boolean(attendance?.breakStart)

  const completed = Boolean(attendance?.checkOut)

  const totalBreakSeconds =
    (attendance?.breakSeconds || 0) +
    (
      onBreak
        ? Math.max(
            0,
            Math.floor(
              (
                currentTime -
                new Date(attendance.breakStart).getTime()
              ) / 1000
            )
          )
        : 0
    )

  let workingSeconds = 0

  if (attendance?.checkIn) {

    workingSeconds = completed
      ? attendance.workingSeconds
      : Math.max(
          0,
          Math.floor(
            (
              currentTime -
              new Date(attendance.checkIn).getTime()
            ) / 1000
          ) - totalBreakSeconds
        )

  }

  async function attendanceAction(action) {

    if (loading) return

    if (action === "check-out") {

      const confirmed = window.confirm(
        "Check out now? You cannot check in again today."
      )

      if (!confirmed) return

    }

    try {

      setLoading(true)

      const response = await api.post(
        `/attendance/${action}`, {workMode}
      )

      toast.success(response.data.message)

      await onRefresh()

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to update attendance"
      )

      await onRefresh()

    } finally {

      setLoading(false)

    }
  }

  return (

    <div className="relative overflow-hidden bg-gradient-to-br from-[#071D49] via-[#124DB4] to-[#2878ED] p-7 md:p-9 rounded-3xl text-white shadow-lg">

      <div className="absolute -right-28 -top-36 w-96 h-96 border-[45px] border-white/10 rounded-full" />

      <div className="absolute right-44 -bottom-40 w-72 h-72 border-[30px] border-white/5 rounded-full" />

      <div className="relative z-10">

        <div className="flex flex-wrap justify-between items-center gap-5">

          <div>

            <div className="flex items-center gap-2 text-blue-100 text-sm">

              <Clock3 size={18} />

              {new Date(currentTime).toLocaleDateString(
                "en-IN",
                {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "Asia/Kolkata"
                }
              )}

            </div>

            <h1 className="text-3xl md:text-5xl font-bold mt-4 tabular-nums">

              {new Date(currentTime).toLocaleTimeString(
                "en-IN",
                {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                  hour12: true,
                  timeZone: "Asia/Kolkata"
                }
              )}

            </h1>

            <p className="text-blue-200 mt-3 text-sm">

              General Shift • 09:30 AM – 06:30 PM IST

            </p>

          </div>

          <div className="bg-white/15 border border-white/20 rounded-2xl p-6 backdrop-blur-md">

            <div className="flex items-center gap-2 text-sm text-blue-100">

              <Timer size={18} />

              Working Hours

            </div>

            <h2 className="text-4xl font-bold mt-3 tabular-nums">

              {formatDuration(workingSeconds)}

            </h2>

            <p className="text-xs text-blue-100 mt-3">

              Break: {formatDuration(totalBreakSeconds)}

            </p>

          </div>

        </div>

        {/* Progress Bar */}

        <div className="mt-8">

          <div className="flex justify-between text-sm mb-2">

            <span>Daily Progress</span>

            <span>

              {Math.min(
                100,
                Math.round(
                  (workingSeconds / 28800) * 100
                )
              )}%

            </span>

          </div>

          <div className="h-2.5 bg-white/20 rounded-full overflow-hidden">

            <div
              className="h-full bg-emerald-400 rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(
                  100,
                  (workingSeconds / 28800) * 100
                )}%`
              }}
            />

          </div>

        </div>

        {/* Details */}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mt-8">

          <div>

            <p className="text-blue-200 text-xs">
              Check In
            </p>

            <p className="font-semibold mt-2">
              {formatTime(attendance?.checkIn)}
            </p>

          </div>

          <div>

            <p className="text-blue-200 text-xs">
              Check Out
            </p>

            <p className="font-semibold mt-2">
              {formatTime(attendance?.checkOut)}
            </p>

          </div>

          <div>

            <p className="text-blue-200 text-xs">
              Current Status
            </p>

            <p className="font-semibold mt-2">
              {attendance?.status || "Not Checked In"}
            </p>

          </div>

          <div>

            <p className="text-blue-200 text-xs">
              Late Arrival
            </p>

            <p className="font-semibold mt-2">

              {attendance?.isLate
                ? `${attendance.lateMinutes} min`
                : "0 min"}

            </p>

          </div>

        </div>

        {!attendance && <select aria-label="Work mode" value={workMode} onChange={e=>setMode(e.target.value)} className="rounded-lg p-2 text-slate-800 bg-white"><option>Office</option><option>WFH</option><option>Field</option></select>}
        {/* Buttons */}

        <div className="flex flex-wrap items-center gap-4 mt-8">

          {!attendance && (

            <button
              disabled={loading}
              onClick={() => attendanceAction("check-in")}
              className="bg-emerald-500 hover:bg-emerald-600 text-white px-7 py-3.5 rounded-xl font-semibold flex items-center gap-2 disabled:opacity-50"
            >

              <LogIn size={20} />

              {loading ? "Please wait..." : "Check In"}

            </button>

          )}

          {isWorking && !onBreak && (

            <button
              disabled={loading}
              onClick={() =>
                attendanceAction("break-start")
              }
              className="bg-amber-400 hover:bg-amber-500 text-slate-900 px-6 py-3.5 rounded-xl flex items-center gap-2 font-semibold disabled:opacity-50"
            >

              <Coffee size={20} />

              Start Break

            </button>

          )}

          {onBreak && (

            <button
              disabled={loading}
              onClick={() =>
                attendanceAction("break-end")
              }
              className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3.5 rounded-xl flex items-center gap-2 font-semibold disabled:opacity-50"
            >

              <Play size={19} />

              End Break

            </button>

          )}

          {isWorking && (

            <button
              disabled={loading || onBreak}
              onClick={() =>
                attendanceAction("check-out")
              }
              className="bg-red-500 hover:bg-red-600 text-white px-6 py-3.5 rounded-xl flex items-center gap-2 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >

              <LogOut size={20} />

              Check Out

            </button>

          )}

          {completed && (

            <div className="bg-white/15 rounded-xl px-6 py-3">

              Attendance completed for {attendance.date}

            </div>

          )}

        </div>

      </div>

    </div>

  )
}

export default AttendanceClock