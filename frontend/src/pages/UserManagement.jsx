import { useState, useEffect } from "react"

import {
  ShieldCheck,
  Search,
  Power,
  Users
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../services/api"

function UserManagement({ user, darkMode }) {

  const [users, setUsers] = useState([])

  const [search, setSearch] = useState("")

  const [loading, setLoading] = useState(true)

  const [saving, setSaving] = useState(false)

  const roles = [
    "Admin",
    "HR",
    "Manager",
    "Employee"
  ]

  async function fetchUsers() {

    try {

      const response = await api.get("/admin/users")

      setUsers(response.data.users)

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to load users"
      )

    } finally {

      setLoading(false)

    }
  }

  useEffect(() => {
    if (user.role === "Admin") {
      fetchUsers()
    }
  }, [user.role])

  async function changeRole(account, role) {

    const confirmed = window.confirm(
      `Change ${account.name}'s role to ${role}? This will end their current session.`
    )

    if (!confirmed) return

    try {

      setSaving(true)

      const response = await api.put(
        `/admin/users/${account._id}/role`,
        { role }
      )

      toast.success(response.data.message)

      await fetchUsers()

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to update role"
      )

    } finally {

      setSaving(false)

    }
  }

  async function changeStatus(account) {

    const action = account.isActive
      ? "Disable"
      : "Enable"

    const confirmed = window.confirm(
      `${action} ${account.name}'s account?`
    )

    if (!confirmed) return

    try {

      setSaving(true)

      const response = await api.put(
        `/admin/users/${account._id}/status`,
        {
          isActive: !account.isActive
        }
      )

      toast.success(response.data.message)

      await fetchUsers()

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to change status"
      )

    } finally {

      setSaving(false)

    }
  }

  const filteredUsers = users.filter((account) =>

    `${account.name} ${account.email} ${account.employeeId}`
      .toLowerCase()
      .includes(search.toLowerCase())

  )

  if (user.role !== "Admin") {
    return <p>Access Denied</p>
  }

  return (

    <div className="space-y-6">

      <div className="bg-gradient-to-r from-[#002B5B] to-blue-600 text-white p-7 rounded-3xl">

        <ShieldCheck size={40} />

        <h1 className="text-2xl font-bold mt-4">
          User Access Management
        </h1>

        <p className="text-blue-100 text-sm mt-2">
          Manage employee roles and account permissions.
        </p>

      </div>

      <div className={`
        border rounded-3xl overflow-hidden shadow-sm
        ${darkMode
          ? "bg-[#152238] border-slate-700"
          : "bg-white border-slate-100"
        }
      `}>

        <div className="p-6 flex flex-wrap justify-between items-center gap-4">

          <div className="flex gap-3 items-center">

            <Users className="text-blue-500" />

            <h2 className="font-bold text-lg">
              User Accounts ({users.length})
            </h2>

          </div>

          <div className="relative">

            <Search
              size={18}
              className="absolute left-4 top-3.5 text-slate-400"
            />

            <input
              placeholder="Search accounts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`
                rounded-xl border pl-11 pr-4 py-3 text-sm
                ${darkMode
                  ? "bg-slate-800 border-slate-700"
                  : "bg-slate-50 border-slate-200"
                }
              `}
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
                text-xs uppercase tracking-wide
                ${darkMode
                  ? "bg-slate-800"
                  : "bg-slate-50"
                }
              `}>

                <tr>
                  <th className="p-5">Employee</th>
                  <th className="p-5">ID</th>
                  <th className="p-5">Role</th>
                  <th className="p-5">Status</th>
                  <th className="p-5">Action</th>
                </tr>

              </thead>

              <tbody>

                {filteredUsers.map((account) => {

                  const self = account._id === user._id

                  const pending =
                    account.accountActivated === false

                  return (

                    <tr
                      key={account._id}
                      className={`border-b ${
                        darkMode
                          ? "border-slate-700"
                          : "border-slate-100"
                      }`}
                    >

                      <td className="p-5">

                        <p className="font-semibold text-sm">

                          {account.name}

                          {self && (
                            <span className="text-blue-500 ml-2">
                              (You)
                            </span>
                          )}

                        </p>

                        <p className="text-xs text-slate-400 mt-1">

                          {account.email}

                        </p>

                      </td>

                      <td className="p-5 text-sm text-blue-500 font-semibold">

                        {account.employeeId}

                      </td>

                      <td className="p-5">

                        <select
                          value={account.role}
                          disabled={self || pending || saving}
                          onChange={(e) =>
                            changeRole(
                              account,
                              e.target.value
                            )
                          }
                          className={`
                            rounded-xl px-3 py-2 text-sm border
                            disabled:opacity-60
                            ${darkMode
                              ? "bg-slate-800 border-slate-700"
                              : "bg-white border-slate-200"
                            }
                          `}
                        >

                          {roles.map((role) => (
                            <option key={role}>
                              {role}
                            </option>
                          ))}

                        </select>

                      </td>

                      <td className="p-5">

                        <span className={`
                          rounded-full px-3 py-1.5 text-xs font-semibold
                          ${pending
                            ? "bg-amber-100 text-amber-700"
                            : account.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                          }
                        `}>

                          {pending
                            ? "Pending"
                            : account.isActive
                            ? "Active"
                            : "Disabled"}

                        </span>

                      </td>

                      <td className="p-5">

                        {!self && !pending && (

                          <button
                            disabled={saving}
                            onClick={() => changeStatus(account)}
                            className={`
                              flex gap-2 items-center rounded-xl
                              px-4 py-2 text-sm font-semibold
                              disabled:opacity-50
                              ${account.isActive
                                ? "bg-red-100 text-red-600"
                                : "bg-green-100 text-green-600"
                              }
                            `}
                          >

                            <Power size={16} />

                            {account.isActive
                              ? "Disable"
                              : "Enable"}

                          </button>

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

    </div>

  )
}

export default UserManagement