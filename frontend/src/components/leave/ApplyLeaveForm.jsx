import {useData} from "../../services/workspace"
import { useState } from "react"

import {
  X,
  CalendarDays,
  Send,
  Info
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../../services/api"

function ApplyLeaveForm({
  balances,
  today,
  year,
  darkMode,
  onClose,
  onSuccess
}) {

  const {data:calendar}=useData("/calendar?start="+year+"-01-01&end="+year+"-12-31")
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    leaveType: "",
    portion: "Full",
    startDate: "",
    endDate: "",
    reason: ""
  })

  const inputClass = `
    w-full border rounded-xl px-4 py-3
    text-sm outline-none mt-2
    focus:border-blue-500
    ${darkMode
      ? "bg-slate-800 border-slate-600 text-white"
      : "bg-white border-slate-200 text-slate-800"
    }
  `

  function handleChange(e) {

    setForm({
      ...form,
      [e.target.name]: e.target.value
    })

  }

  function calculateDays() {

    if (!form.startDate || !form.endDate) {
      return 0
    }

    const start = new Date(
      `${form.startDate}T00:00:00Z`
    )

    const end = new Date(
      `${form.endDate}T00:00:00Z`
    )

    if (
      start > end ||
      form.startDate.slice(0, 4) !==
      form.endDate.slice(0, 4)
    ) {
      return 0
    }

    let days = 0

    while (start <= end) {

      const day = start.getUTCDay()

      if (!(calendar?.off||[0,6]).includes(day) && !calendar?.holidays.includes(start.toISOString().slice(0,10))) {
        days++
      }

      start.setUTCDate(
        start.getUTCDate() + 1
      )

    }

    if (form.portion !== "Full") return days && form.startDate===form.endDate ? 0.5 : 0
    return days
  }

  const totalDays = calculateDays()

  const selectedBalance = balances.find(
    (item) => item.type === form.leaveType
  )

  const minimumDate =
    `${year}-01-01` > today
      ? `${year}-01-01`
      : today

  async function handleSubmit(e) {

    e.preventDefault()

    if (loading) return

    if (!totalDays) {

      toast.error("Please select valid working days")

      return
    }

    if (
      !selectedBalance ||
      totalDays > selectedBalance.available
    ) {

      toast.error("Insufficient leave balance")

      return

    }

    try {

      setLoading(true)

      const response = await api.post(
        "/leaves/apply",
        form
      )

      toast.success(response.data.message)

      onSuccess()

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to apply for leave"
      )

    } finally {

      setLoading(false)

    }
  }

  return (

    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-[70] p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Apply leave"
        className={`
          rounded-3xl max-w-xl w-full
          max-h-[90vh] overflow-y-auto shadow-2xl
          ${darkMode
            ? "bg-[#152238] text-white"
            : "bg-white text-slate-800"
          }
        `}
      >

        {/* Header */}

        <div className="bg-gradient-to-r from-[#003B80] to-blue-600 text-white p-6 flex justify-between items-center">

          <div className="flex items-center gap-3">

            <CalendarDays size={27} />

            <div>

              <h2 className="font-bold text-xl">
                Apply for Leave
              </h2>

              <p className="text-xs text-blue-100 mt-1">
                Submit a new leave request
              </p>

            </div>

          </div>

          <button
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
            className="p-2 rounded-xl bg-white/15"
          >
            <X size={22} />
          </button>

        </div>

        {/* Form */}

        <form
          onSubmit={handleSubmit}
          className="p-7 space-y-5"
        >

          <label className="block text-sm font-semibold">

            Leave Type *

            <select
              name="leaveType"
              value={form.leaveType}
              onChange={handleChange}
              className={inputClass}
              required
            >

              <option value="">
                Select leave type
              </option>

              {balances.map((item) => (

                <option
                  key={item.type}
                  value={item.type}
                >

                  {item.type} — {item.available} days available

                </option>

              ))}

            </select>

          </label>

          <label>Duration
            <select className={inputClass} name="portion" value={form.portion} onChange={handleChange}>
              <option value="Full">Full days</option>
              <option value="Morning">Morning off</option>
              <option value="Afternoon">Afternoon off</option>
            </select>
            {form.portion!=="Full" && <small>Select the same working date for both dates.</small>}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

            <label className="text-sm font-semibold">

              Start Date *

              <input
                type="date"
                name="startDate"
                value={form.startDate}
                min={minimumDate}
                max={`${year}-12-31`}
                onChange={handleChange}
                className={inputClass}
                required
              />

            </label>

            <label className="text-sm font-semibold">

              End Date *

              <input
                type="date"
                name="endDate"
                value={form.endDate}
                min={form.startDate || minimumDate}
                max={`${year}-12-31`}
                onChange={handleChange}
                className={inputClass}
                required
              />

            </label>

          </div>

          {/* Leave Summary */}

          <div className="bg-blue-50 rounded-2xl p-5 text-blue-900">

            <div className="flex justify-between items-center">

              <span className="text-sm">
                Requested Days
              </span>

              <strong className="text-2xl">
                {totalDays}
              </strong>

            </div>

            <div className="flex justify-between items-center mt-4">

              <span className="text-sm">
                Available Balance
              </span>

              <strong>
                {selectedBalance?.available ?? 0}
              </strong>

            </div>

            <div className="flex justify-between items-center mt-4">

              <span className="text-sm">
                Balance After Request
              </span>

              <strong>

                {(selectedBalance?.available || 0) -
                  totalDays}

              </strong>

            </div>

          </div>

          <label className="block text-sm font-semibold">

            Reason for Leave *

            <textarea
              name="reason"
              rows={4}
              placeholder="Enter reason for your leave..."
              value={form.reason}
              onChange={handleChange}
              className={inputClass}
              minLength={5}
              maxLength={1000}
              required
            />

          </label>

          <div className="flex gap-3 text-sm text-slate-400">

            <Info size={18} className="shrink-0" />

            Configured days off and applicable closures are excluded.

          </div>

          <div className="flex justify-end gap-3">

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-5 py-3 border border-slate-300 rounded-xl"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex gap-2 items-center bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl disabled:opacity-50"
            >

              <Send size={18} />

              {loading ? "Submitting..." : "Submit Request"}

            </button>

          </div>

        </form>

      </div>

    </div>

  )
}

export default ApplyLeaveForm