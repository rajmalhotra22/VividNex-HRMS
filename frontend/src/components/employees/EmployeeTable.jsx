import { useState } from "react"

import {
  Eye,
  Pencil,
  Trash2,
  Users,
  KeyRound,
  Copy,
  X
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

  async function generateLink(employee) {

    if (generating) return

    const confirmed = window.confirm(
      `Generate a new link for ${employee.name}? The previous link will expire immediately.`
    )

    if (!confirmed) return

    try {

      setGenerating(true)

      const response = await api.post(
        `/account/regenerate/${employee._id}`
      )

      setActivation(response.data)

      toast.success("Activation link generated")

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to generate activation link"
      )

    } finally {

      setGenerating(false)

    }
  }

  async function copyLink() {

    try {

      await navigator.clipboard.writeText(
        activation.activationLink
      )

      toast.success("Link copied successfully")

    } catch {

      toast.error("Please copy the link manually")

    }
  }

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

      <div className="overflow-x-auto">

        <table className="w-full text-left whitespace-nowrap">

          <thead className={`
            text-xs uppercase tracking-wider
            ${darkMode
              ? "bg-slate-800 text-slate-300"
              : "bg-slate-50 text-slate-500"
            }
          `}>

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
                    ${darkMode
                      ? "border-slate-700 hover:bg-slate-800"
                      : "border-slate-100 hover:bg-blue-50/50"
                    }
                  `}
                >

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

                  <td className="px-6 py-5 text-blue-500 text-sm font-semibold">

                    {employee.employeeId}

                  </td>

                  <td className="px-6 py-5 text-sm">

                    {employee.department || "Unassigned"}

                  </td>

                  <td className="px-6 py-5 text-sm">

                    {employee.designation || employee.role}

                  </td>

                  <td className="px-6 py-5">

                    <span className={`
                      inline-flex items-center gap-2
                      px-3 py-1.5 rounded-full
                      text-xs font-semibold
                      ${status.style}
                    `}>

                      <span className="w-2 h-2 rounded-full bg-current" />

                      {status.name}

                    </span>

                  </td>

                  <td className="px-6 py-5">

                    <div className="flex items-center gap-2">

                      {canView && (

                        <button
                          onClick={() => onView(employee._id)}
                          title="View Employee"
                          className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200"
                        >
                          <Eye size={17} />
                        </button>

                      )}

                      {canEdit && (

                        <button
                          onClick={() => onEdit(employee._id)}
                          title="Edit Employee"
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
                          title="Generate Activation Link"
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

          <div className={`
            max-w-lg w-full p-7 rounded-3xl shadow-2xl
            ${darkMode
              ? "bg-slate-800 text-white"
              : "bg-white text-slate-800"
            }
          `}>

            <div className="flex justify-between items-center">

              <div className="p-3 rounded-xl bg-purple-100">

                <KeyRound
                  size={28}
                  className="text-purple-600"
                />

              </div>

              <button
                onClick={() => setActivation(null)}
                aria-label="Close"
              >
                <X size={24} />
              </button>

            </div>

            <h2 className="text-xl font-bold mt-5">
              Account Activation Link
            </h2>

            <p className="mt-3 text-sm">

              Employee ID: {activation.employeeId}

            </p>

            <p className="mt-3 text-sm text-slate-400">

              This private link is valid for 24 hours.

            </p>

            <input
              readOnly
              aria-label="Activation link"
              value={activation.activationLink}
              className="w-full rounded-xl mt-5 border border-slate-300 p-3 text-sm"
            />

            <button
              onClick={copyLink}
              className="w-full flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 rounded-xl py-3 text-white font-semibold mt-5"
            >

              <Copy size={19} />

              Copy Activation Link

            </button>

          </div>

        </div>

      )}

    </>
  )
}

export default EmployeeTable