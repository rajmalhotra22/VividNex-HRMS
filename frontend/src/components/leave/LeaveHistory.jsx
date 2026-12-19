import { useState } from "react"

import {
  History,
  XCircle,
  CalendarDays
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../../services/api"

function formatDate(date) {

  return new Date(
    `${date}T00:00:00+05:30`
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  })
}

function LeaveHistory({
  leaves,
  darkMode,
  onRefresh,
  today
}) {

  const [filter, setFilter] = useState("All")

  const [loading, setLoading] = useState(false)

  const statusColors = {
    Pending: "bg-amber-100 text-amber-700",

    Approved: "bg-emerald-100 text-emerald-700",

    Rejected: "bg-red-100 text-red-700",

    Cancelled: "bg-slate-100 text-slate-600",

    "Manager Approved": "bg-blue-100 text-blue-700"
  }

  const filteredLeaves = filter === "All"
    ? leaves
    : leaves.filter(
        (leave) => leave.status === filter
      )

  async function cancelLeave(id) {

    const confirmed = window.confirm(
      "Are you sure you want to cancel this leave?"
    )

    if (!confirmed) return

    try {

      setLoading(true)

      const response = await api.put(
        `/leaves/${id}/cancel`
      )

      toast.success(response.data.message)

      await onRefresh()

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to cancel leave"
      )

    } finally {

      setLoading(false)

    }
  }

  return (

    <div className={`
      rounded-3xl border shadow-sm overflow-hidden
      ${darkMode
        ? "bg-[#152238] border-slate-700"
        : "bg-white border-slate-100"
      }
    `}>

      <div className="flex flex-wrap justify-between items-center p-6 gap-4">

        <div className="flex gap-3 items-center">

          <div className="p-3 rounded-xl bg-blue-100">

            <History
              size={23}
              className="text-blue-600"
            />

          </div>

          <div>

            <h2 className="text-lg font-bold">
              Leave History
            </h2>

            <p className="text-xs text-slate-400 mt-1">

              {filteredLeaves.length} Requests

            </p>

          </div>

        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className={`
            border rounded-xl px-4 py-3 text-sm
            ${darkMode
              ? "bg-slate-800 border-slate-700"
              : "bg-slate-50 border-slate-200"
            }
          `}
        >

          <option value="All">All Status</option>
          <option>Pending</option>
          <option>Manager Approved</option>
          <option>Approved</option>
          <option>Rejected</option>
          <option>Cancelled</option>

        </select>

      </div>

      {filteredLeaves.length === 0 ? (

        <div className="flex flex-col items-center justify-center py-20">

          <CalendarDays
            size={55}
            className="text-slate-300"
          />

          <h3 className="font-semibold mt-5">
            No leave requests found
          </h3>

          <p className="text-slate-400 text-sm mt-2">
            Your leave requests will appear here.
          </p>

        </div>

      ) : (

        <div className="overflow-x-auto">

          <table className="w-full text-left whitespace-nowrap">

            <thead className={`
              text-xs uppercase text-slate-400
              ${darkMode ? "bg-slate-800" : "bg-slate-50"}
            `}>

              <tr>

                <th className="p-5">Leave Type</th>
                <th className="p-5">From</th>
                <th className="p-5">To</th>
                <th className="p-5">Days</th>
                <th className="p-5">Reason</th>
                <th className="p-5">Status</th>
                <th className="p-5">Remarks</th>
                <th className="p-5">Action</th>

              </tr>

            </thead>

            <tbody>

              {filteredLeaves.map((leave) => {

                const canCancel =
                  ["Pending", "Manager Approved"]
                    .includes(leave.status) ||
                  (
                    leave.status === "Approved" &&
                    leave.startDate > today
                  )

                return (

                  <tr
                    key={leave._id}
                    className={`
                      border-b text-sm
                      ${darkMode
                        ? "border-slate-700"
                        : "border-slate-100"
                      }
                    `}
                  >

                    <td className="p-5 font-semibold">

                      {leave.leaveType} {leave.totalDays===0.5 && "· "+leave.portion}

                    </td>

                    <td className="p-5">

                      {formatDate(leave.startDate)}

                    </td>

                    <td className="p-5">

                      {formatDate(leave.endDate)}

                    </td>

                    <td className="p-5 font-bold">

                      {leave.totalDays}

                    </td>

                    <td className="p-5">

                      <p className="whitespace-normal min-w-36 max-w-60 break-words">

                        {leave.reason}

                      </p>

                    </td>

                    <td className="p-5">

                      <span className={`
                        px-3 py-1.5 rounded-full text-xs font-semibold
                        ${statusColors[leave.status]}
                      `}>

                        {leave.status}

                      </span>

                    </td>

                    <td className="p-5">

                      <p className="whitespace-normal min-w-28 max-w-56 break-words">

                        {leave.reviewComment || "—"}

                      </p>

                    </td>

                    <td className="p-5">

                      {canCancel ? (

                        <button
                          disabled={loading}
                          onClick={() =>
                            cancelLeave(leave._id)
                          }
                          className="flex items-center gap-2 bg-red-100 text-red-600 rounded-xl px-3 py-2 hover:bg-red-200 disabled:opacity-50"
                        >

                          <XCircle size={16} />

                          Cancel

                        </button>

                      ) : (

                        <span className="text-slate-400">
                          —
                        </span>

                      )}

                    </td>

                  </tr>

                )
              })}

            </tbody>

          </table>

        </div>

      )}

    </div>

  )
}

export default LeaveHistory