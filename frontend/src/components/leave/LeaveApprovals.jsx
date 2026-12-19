import { useState } from "react"

import {
  Check,
  X,
  ClipboardCheck,
  CalendarDays,
  MessageSquare
} from "lucide-react"

import { motion } from "framer-motion"

import toast from "react-hot-toast"

import api from "../../services/api"

function LeaveApprovals({
  requests,
  darkMode,
  onRefresh,
  user
}) {

  const [selected, setSelected] = useState(null)

  const [action, setAction] = useState("")

  const [comment, setComment] = useState("")

  const [loading, setLoading] = useState(false)

  function openReview(leave, type) {

    setSelected(leave)
    setAction(type)
    setComment("")

  }

  function closeReview() {

    setSelected(null)
    setAction("")
    setComment("")

  }

  async function submitReview(e) {

    e.preventDefault()

    if (!selected || loading) return

    if (action === "Reject" && !comment.trim()) {

      toast.error("Please enter a rejection reason")

      return
    }

    try {

      setLoading(true)

      const response = await api.put(
        `/leaves/${selected._id}/review`,
        {
          action,
          comment
        }
      )

      toast.success(response.data.message)

      closeReview()

      await onRefresh()

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to process request"
      )

    } finally {

      setLoading(false)

    }
  }

  const cardClass = darkMode
    ? "bg-[#152238] border-slate-700 text-white"
    : "bg-white border-slate-100 text-slate-800"

  return (

    <div className="space-y-6">

      <div className="flex items-center gap-3">

        <h2 className="font-bold text-xl">

          Pending Approvals

        </h2>

        <span className="bg-orange-100 text-orange-700 text-xs font-bold px-3 py-1 rounded-full">

          {requests.length}

        </span>

      </div>

      {requests.length === 0 ? (

        <div className={`
          flex flex-col items-center justify-center
          rounded-3xl border py-20
          ${cardClass}
        `}>

          <div className="bg-green-100 p-5 rounded-full">

            <ClipboardCheck
              size={45}
              className="text-green-600"
            />

          </div>

          <h2 className="font-bold text-xl mt-5">
            All caught up!
          </h2>

          <p className="text-slate-400 mt-2">
            No pending leave requests.
          </p>

        </div>

      ) : (

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          {requests.map((leave, index) => (

            <motion.div
              key={leave._id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`rounded-3xl border shadow-sm p-6 ${cardClass}`}
            >

              {/* Employee Details */}

              <div className="flex flex-wrap justify-between gap-3 items-center">

                <div className="flex gap-3 items-center">

                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-700 text-white flex items-center justify-center font-bold text-xl">

                    {leave.employee?.name?.charAt(0) || "E"}

                  </div>

                  <div>

                    <h3 className="font-bold">

                      {leave.employee?.name || "Employee"}

                    </h3>

                    <p className="text-xs text-slate-400 mt-1">

                      {leave.employee?.employeeId}
                      {" • "}
                      {leave.employee?.department}

                    </p>

                  </div>

                </div>

                <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-3 py-1.5 rounded-full">

                  {leave.status}

                </span>

              </div>

              {/* Leave Details */}

              <div className={`
                rounded-2xl p-5 mt-6
                ${darkMode ? "bg-slate-800" : "bg-slate-50"}
              `}>

                <div className="flex items-center justify-between gap-3">

                  <div className="flex items-center gap-2">

                    <CalendarDays
                      size={20}
                      className="text-blue-500"
                    />

                    <p className="font-semibold text-sm">

                      {leave.leaveType} {leave.totalDays===0.5 && "· "+leave.portion}

                    </p>

                  </div>

                  <p className="font-bold text-blue-500">

                    {leave.totalDays} Days

                  </p>

                </div>

                <div className="grid grid-cols-2 mt-5 gap-4">

                  <div>

                    <p className="text-xs text-slate-400">
                      Start Date
                    </p>

                    <p className="font-semibold text-sm mt-1">
                      {leave.startDate}
                    </p>

                  </div>

                  <div>

                    <p className="text-xs text-slate-400">
                      End Date
                    </p>

                    <p className="font-semibold text-sm mt-1">
                      {leave.endDate}
                    </p>

                  </div>

                </div>

              </div>

              <div className="mt-5">

                <p className="text-xs text-slate-400">
                  Leave Reason
                </p>

                <p className="text-sm mt-2 leading-6 break-words">

                  {leave.reason}

                </p>

              </div>

              {leave.status === "Manager Approved" && (

                <p className="text-green-500 text-xs font-semibold mt-4">
                  Manager approval completed
                </p>

              )}

              {/* Actions */}

              <div className="flex gap-3 mt-6">

                <button
                  onClick={() =>
                    openReview(leave, "Reject")
                  }
                  className="flex justify-center items-center gap-2 flex-1 bg-red-100 hover:bg-red-200 text-red-600 rounded-xl py-3 font-semibold"
                >

                  <X size={19} />

                  Reject

                </button>

                <button
                  onClick={() =>
                    openReview(leave, "Approve")
                  }
                  className="flex justify-center items-center gap-2 flex-1 bg-green-600 hover:bg-green-700 text-white rounded-xl py-3 font-semibold"
                >

                  <Check size={19} />

                  {user.role === "Manager"
                    ? "Approve & Forward"
                    : "Approve"}

                </button>

              </div>

            </motion.div>

          ))}

        </div>

      )}

      {/* Review Popup */}

      {selected && (

        <div className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm flex items-center justify-center p-5">

          <form
            onSubmit={submitReview}
            className={`rounded-3xl p-7 w-full max-w-lg shadow-2xl ${cardClass}`}
          >

            <div className="flex items-center justify-between">

              <div className="flex items-center gap-3">

                <MessageSquare
                  size={25}
                  className="text-blue-500"
                />

                <h2 className="text-xl font-bold">

                  {action} Leave

                </h2>

              </div>

              <button
                type="button"
                onClick={closeReview}
                disabled={loading}
                aria-label="Close review"
              >

                <X size={22} />

              </button>

            </div>

            <p className="mt-5 text-sm text-slate-400">

              {selected.employee?.name} has requested{" "}
              {selected.totalDays} days of{" "}
              {selected.leaveType}.

            </p>

            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                action === "Reject"
                  ? "Enter rejection reason..."
                  : "Add an optional comment..."
              }
              maxLength={500}
              required={action === "Reject"}
              className={`
                rounded-xl border p-4 mt-5 w-full
                ${darkMode
                  ? "bg-slate-800 border-slate-600"
                  : "bg-white border-slate-200"
                }
              `}
            />

            <button
              type="submit"
              disabled={loading}
              className={`
                w-full py-3 rounded-xl text-white
                mt-5 font-semibold disabled:opacity-50
                ${action === "Approve"
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-red-600 hover:bg-red-700"
                }
              `}
            >

              {loading
                ? "Processing..."
                : `Confirm ${action}`}

            </button>

          </form>

        </div>

      )}

    </div>

  )
}

export default LeaveApprovals