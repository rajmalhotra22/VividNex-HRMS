import { useState } from "react"

import {
  Eye,
  Pencil,
  Trash2,
  Users,
  KeyRound,
  Copy,
  X,
  CheckCircle,
  AlertTriangle
} from "lucide-react"

import toast from "react-hot-toast"
import api from "../../services/api"

function EmployeeTable({
  employees,
  darkMode,
  onView,
  onEdit,
  onDelete,
  user
}) {
  const [activation, setActivation] = useState(null)
  const [generating, setGenerating] = useState(false)

  function getStatus(employee) {
    if (employee.accountActivated === false) {
      return {
        name: "Pending",
        style: "bg-amber-100 text-amber-700"
      }
    }

    if (employee.isActive) {
      return {
        name: "Active",
        style: "bg-emerald-100 text-emerald-700"
      }
    }

    return {
      name: "Inactive",
      style: "bg-red-100 text-red-700"
    }
  }

  // Regenerate activation link and send OTP

  async function generateLink(employee) {
    if (generating) return

    const confirmed = window.confirm(
      `Generate a new activation link and OTP for ${employee.name}? The previous link and OTP will expire immediately.`
    )

    if (!confirmed) return

    try {
      setGenerating(true)

      const response = await api.post(
        `/account/regenerate/${employee._id}`
      )

      setActivation({
        ...response.data,
        employeeName: employee.name,
        employeeEmail: employee.email
      })

      if (response.data.emailSent === true) {
        toast.success("New activation link and OTP sent")
      } else {
        toast(
          "Activation link generated, but email delivery was not confirmed.",
          { icon: "⚠️" }
        )
      }

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to generate activation link"
      )
    } finally {
      setGenerating(false)
    }
  }

  // Copy activation link

  async function copyLink() {
    if (!activation?.activationLink) return

    try {
      await navigator.clipboard.writeText(
        activation.activationLink
      )

      toast.success("Link copied successfully")

    } catch {
      toast.error("Please copy the link manually")
    }
  }

  // Empty employee list

  if (employees.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">

        <Users size={55} className="text-slate-300" />

        <h3 className="font-semibold mt-4">
          No employees found
        </h3>

        <p className="text-sm text-slate-400 mt-2">
          Try changing your search or filters.
        </p>

      </div>
    )
  }

  return (
    <>

      {/* Employee Table */}

      <div className="overflow-x-auto">

        <table className="w-full text-left whitespace-nowrap">

          <thead
            className={`
              text-xs uppercase tracking-wider
              ${
                darkMode
                  ? "bg-slate-800 text-slate-300"
                  : "bg-slate-50 text-slate-500"
              }
            `}
          >

            <tr>
              <th className="px-6 py-4">Employee</th>
              <th className="px-6 py-4">Employee ID</th>
              <th className="px-6 py-4">Department</th>
              <th className="px-6 py-4">Designation</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Actions</th>
            </tr>

          </thead>

          <tbody>

            {employees.map((employee) => {

              const status = getStatus(employee)

              const initials = employee.name
                .split(" ")
                .filter(Boolean)
                .map((word) => word[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()

              const canView =
                user.role === "Admin" ||
                (
                  user.role === "HR" &&
                  employee.role !== "Admin"
                )

              const canEdit =
                user.role === "Admin" ||
                (
                  user.role === "HR" &&
                  employee.role === "Employee"
                )

              return (

                <tr
                  key={employee._id}
                  className={`
                    border-b transition-colors
                    ${
                      darkMode
                        ? "border-slate-700 hover:bg-slate-800"
                        : "border-slate-100 hover:bg-blue-50/50"
                    }
                  `}
                >

                  {/* Employee Name and Photo */}

                  <td className="px-6 py-5">

                    <div className="flex items-center gap-3">

                      {employee.profilePhoto ? (

                        <img
                          src={employee.profilePhoto}
                          alt={employee.name}
                          className="w-11 h-11 rounded-full object-cover"
                        />

                      ) : (

                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold text-sm">

                          {initials}

                        </div>

                      )}

                      <div>

                        <p className="font-semibold text-sm">
                          {employee.name}
                        </p>

                        <p className="text-xs text-slate-400 mt-1">
                          {employee.email}
                        </p>

                      </div>

                    </div>

                  </td>

                  {/* Employee ID */}

                  <td className="px-6 py-5 text-blue-500 text-sm font-semibold">

                    {employee.employeeId}

                  </td>

                  {/* Department */}

                  <td className="px-6 py-5 text-sm">

                    {employee.department || "Unassigned"}

                  </td>

                  {/* Designation */}

                  <td className="px-6 py-5 text-sm">

                    {employee.designation || employee.role}

                  </td>

                  {/* Status */}

                  <td className="px-6 py-5">

                    <span
                      className={`
                        inline-flex items-center gap-2
                        px-3 py-1.5 rounded-full
                        text-xs font-semibold
                        ${status.style}
                      `}
                    >

                      <span className="w-2 h-2 rounded-full bg-current" />

                      {status.name}

                    </span>

                  </td>

                  {/* Employee Actions */}

                  <td className="px-6 py-5">

                    <div className="flex items-center gap-2">

                      {canView && (

                        <button
                          onClick={() => onView(employee._id)}
                          title="View Employee"
                          aria-label={`View ${employee.name}`}
                          className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200"
                        >
                          <Eye size={17} />
                        </button>

                      )}

                      {canEdit && (

                        <button
                          onClick={() => onEdit(employee._id)}
                          title="Edit Employee"
                          aria-label={`Edit ${employee.name}`}
                          className="p-2 bg-emerald-100 text-emerald-600 rounded-lg hover:bg-emerald-200"
                        >
                          <Pencil size={17} />
                        </button>

                      )}

                      {canEdit &&
                        employee.role === "Employee" &&
                        employee.accountActivated === false && (

                        <button
                          onClick={() => generateLink(employee)}
                          disabled={generating}
                          title="Regenerate Activation Link and OTP"
                          aria-label={`Regenerate activation for ${employee.name}`}
                          className="p-2 bg-purple-100 text-purple-600 rounded-lg hover:bg-purple-200 disabled:opacity-50"
                        >
                          <KeyRound size={17} />
                        </button>

                      )}

                      {user.role === "Admin" &&
                        employee.role !== "Admin" && (

                        <button
                          onClick={() => onDelete(employee)}
                          title="Delete Employee"
                          aria-label={`Delete ${employee.name}`}
                          className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                        >
                          <Trash2 size={17} />
                        </button>

                      )}

                      {!canView && !canEdit && (

                        <span className="text-slate-400">
                          —
                        </span>

                      )}

                    </div>

                  </td>

                </tr>

              )
            })}

          </tbody>

        </table>

      </div>

      {/* Activation Popup */}

      {activation && (

        <div className="fixed inset-0 z-[80] flex justify-center items-center bg-black/50 backdrop-blur-sm p-5">

          <div
            className={`
              max-w-lg w-full p-7 rounded-3xl shadow-2xl
              max-h-[90vh] overflow-y-auto
              ${
                darkMode
                  ? "bg-slate-800 text-white"
                  : "bg-white text-slate-800"
              }
            `}
          >

            <div className="flex justify-between items-center">

              <div className="p-3 rounded-xl bg-purple-100">

                <KeyRound
                  size={28}
                  className="text-purple-600"
                />

              </div>

              <button
                onClick={() => setActivation(null)}
                aria-label="Close activation details"
              >
                <X size={24} />
              </button>

            </div>

            <h2 className="text-xl font-bold mt-5">
              Account Activation Link
            </h2>

            {/* Email Delivery Status */}

            {activation.emailSent === true ? (

              <div
                role="status"
                className={`
                  mt-4 p-4 rounded-xl border
                  flex items-start gap-3
                  ${
                    darkMode
                      ? "bg-green-900/20 border-green-800 text-green-400"
                      : "bg-green-50 border-green-200 text-green-700"
                  }
                `}
              >

                <CheckCircle
                  size={22}
                  className="shrink-0 mt-0.5"
                />

                <div>

                  <p className="font-semibold text-sm">
                    Activation Email Sent
                  </p>

                  <p className="text-xs mt-1 leading-5">
                    The new activation link and OTP were
                    successfully submitted to the email service.
                    Ask the employee to check their inbox
                    or spam folder.
                  </p>

                </div>

              </div>

            ) : (

              <div
                role="alert"
                className={`
                  mt-4 p-4 rounded-xl border
                  flex items-start gap-3
                  ${
                    darkMode
                      ? "bg-amber-900/20 border-amber-800 text-amber-400"
                      : "bg-amber-50 border-amber-200 text-amber-700"
                  }
                `}
              >

                <AlertTriangle
                  size={22}
                  className="shrink-0 mt-0.5"
                />

                <div>

                  <p className="font-semibold text-sm">
                    Email Delivery Not Confirmed
                  </p>

                  <p className="text-xs mt-1 leading-5">
                    A new activation link has been generated,
                    but email delivery could not be confirmed.
                    Check the email configuration and regenerate
                    the link again when the service is available.
                  </p>

                </div>

              </div>

            )}

            {/* Employee Information */}

            <div
              className={`mt-5 p-4 rounded-xl space-y-3 ${
                darkMode
                  ? "bg-slate-900/50"
                  : "bg-slate-50"
              }`}
            >

              <p className="text-sm">
                Employee Name:
                <strong className="ml-2">
                  {activation.employeeName}
                </strong>
              </p>

              <p className="text-sm">
                Employee ID:
                <strong className="text-blue-500 ml-2">
                  {activation.employeeId}
                </strong>
              </p>

              <p className="text-sm break-all">
                Email:
                <strong className="ml-2">
                  {activation.employeeEmail}
                </strong>
              </p>

            </div>

            {/* Validity Information */}

            <div className="grid grid-cols-2 gap-3 mt-4">

              <div
                className={`rounded-xl border p-3 ${
                  darkMode
                    ? "bg-slate-900/50 border-slate-700"
                    : "bg-slate-50 border-slate-200"
                }`}
              >

                <p className="text-xs text-slate-400">
                  Activation Link Validity
                </p>

                <p className="font-bold text-blue-500 mt-1">
                  24 Hours
                </p>

              </div>

              <div
                className={`rounded-xl border p-3 ${
                  darkMode
                    ? "bg-slate-900/50 border-slate-700"
                    : "bg-slate-50 border-slate-200"
                }`}
              >

                <p className="text-xs text-slate-400">
                  OTP Validity After Generation
                </p>

                <p className="font-bold text-blue-500 mt-1">
                  5 Minutes
                </p>

              </div>

            </div>

            {/* Activation Link */}

            <p className="mt-4 text-sm text-slate-400">
              Private account activation link.
            </p>

            <input
              readOnly
              aria-label="Activation link"
              value={activation.activationLink}
              className={`
                w-full rounded-xl mt-3 border p-3 text-sm
                ${
                  darkMode
                    ? "bg-slate-900 border-slate-700 text-white"
                    : "bg-white border-slate-300 text-slate-700"
                }
              `}
            />

            <button
              onClick={copyLink}
              className="w-full flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 rounded-xl py-3 text-white font-semibold mt-4"
            >

              <Copy size={19} />

              Copy Activation Link

            </button>

            <p className="text-xs text-amber-500 mt-4 leading-5">
              The previous activation link is no longer valid.
              Share the new link privately with the intended
              employee only. OTP verification is required
              to activate the account.
            </p>

            <button
              onClick={() => setActivation(null)}
              className={`w-full mt-4 py-3 rounded-xl border font-medium ${
                darkMode
                  ? "border-slate-700 hover:bg-slate-700"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              Done
            </button>

          </div>

        </div>

      )}

    </>
  )
}

export default EmployeeTable