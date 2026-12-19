import { useState, useEffect } from "react"

import {
  Building2,
  Plus,
  Pencil,
  Trash2,
  Users,
  UserPlus,
  X,
  Search,
  Crown
} from "lucide-react"

import { motion } from "framer-motion"

import toast from "react-hot-toast"

import api from "../services/api"

function Departments({ user, darkMode }) {

  const [departments, setDepartments] = useState([])

  const [members, setMembers] = useState([])

  const [loading, setLoading] = useState(true)

  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState("")

  const [modal, setModal] = useState("")

  const [selected, setSelected] = useState(null)

  const [employeeId, setEmployeeId] = useState("")

  const [form, setForm] = useState({
    name: "",
    description: "",
    head: ""
  })

  const canManage = ["Admin", "HR"].includes(
    user.role
  )

  const colors = [
    "bg-blue-100 text-blue-600",
    "bg-purple-100 text-purple-600",
    "bg-green-100 text-green-600",
    "bg-orange-100 text-orange-600",
    "bg-pink-100 text-pink-600",
    "bg-cyan-100 text-cyan-600"
  ]

  const cardClass = darkMode
    ? "bg-[#152238] border-slate-700 text-white"
    : "bg-white border-slate-100 text-slate-800"

  const inputClass = `
    w-full px-4 py-3 rounded-xl border outline-none
    focus:border-blue-500 text-sm
    ${darkMode
      ? "bg-slate-800 border-slate-600 text-white"
      : "bg-white border-slate-200 text-slate-800"
    }
  `

  async function fetchDepartments() {

    try {

      setLoading(true)

      const response = await api.get("/departments")

      setDepartments(response.data.departments)

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to load departments"
      )

    } finally {

      setLoading(false)

    }
  }

  useEffect(() => {
    fetchDepartments()
  }, [])

  function closeModal() {

    setModal("")
    setSelected(null)
    setMembers([])
    setEmployeeId("")

    setForm({
      name: "",
      description: "",
      head: ""
    })
  }

  async function openDepartment(item, type) {

    try {

      const response = await api.get(
        `/departments/${item._id}/members`
      )

      setMembers(response.data.employees)

      setSelected(item)

      setForm({
        name: item.name,
        description: item.description || "",
        head: item.head?._id || ""
      })

      setModal(type)

    } catch {

      toast.error("Unable to load department members")

    }
  }

  async function saveDepartment(e) {

    e.preventDefault()

    if (saving) return

    try {

      setSaving(true)

      const response = selected
        ? await api.put(
            `/departments/${selected._id}`,
            form
          )
        : await api.post("/departments", form)

      toast.success(response.data.message)

      closeModal()

      await fetchDepartments()

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to save department"
      )

    } finally {

      setSaving(false)

    }
  }

  async function assignEmployee(e) {

    e.preventDefault()

    try {

      setSaving(true)

      const response = await api.put(
        `/departments/${selected._id}/assign`,
        { employeeId }
      )

      toast.success(response.data.message)

      closeModal()

      await fetchDepartments()

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Employee assignment failed"
      )

    } finally {

      setSaving(false)

    }
  }

  async function deleteDepartment(item) {

    const confirmation = window.confirm(
      `Delete ${item.name} department?`
    )

    if (!confirmation) return

    try {

      const response = await api.delete(
        `/departments/${item._id}`
      )

      toast.success(response.data.message)

      await fetchDepartments()

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to delete department"
      )

    }
  }

  const filteredDepartments = departments.filter(
    (item) =>
      item.name.toLowerCase().includes(
        search.toLowerCase()
      )
  )

  const totalEmployees = departments.reduce(
    (sum, item) => sum + item.employeeCount,
    0
  )

  return (

    <div className="space-y-6">

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>

          <h1 className="text-2xl font-bold">
            Department Management
          </h1>

          <p className="text-sm text-slate-400 mt-2">

            Manage teams, department heads and employees.

          </p>

        </div>

        {canManage && (

          <button
            onClick={() => setModal("form")}
            className="flex gap-2 items-center bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl shadow-lg shadow-blue-500/20"
          >

            <Plus size={20} />

            Add Department

          </button>

        )}

      </div>

      {/* Statistics */}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">

        <div className={`rounded-2xl p-6 border ${cardClass}`}>

          <Building2
            className="text-blue-500"
            size={29}
          />

          <h2 className="text-3xl font-bold mt-4">
            {departments.length}
          </h2>

          <p className="text-sm text-slate-400 mt-1">
            Total Departments
          </p>

        </div>

        <div className={`rounded-2xl p-6 border ${cardClass}`}>

          <Users
            className="text-emerald-500"
            size={29}
          />

          <h2 className="text-3xl font-bold mt-4">
            {totalEmployees}
          </h2>

          <p className="text-sm text-slate-400 mt-1">
            Assigned Employees
          </p>

        </div>

        <div className={`rounded-2xl p-6 border ${cardClass}`}>

          <Crown
            className="text-orange-500"
            size={29}
          />

          <h2 className="text-3xl font-bold mt-4">

            {departments.filter(
              (item) => item.head
            ).length}

          </h2>

          <p className="text-sm text-slate-400 mt-1">
            Department Heads
          </p>

        </div>

      </div>

      {/* Search */}

      <div className="relative max-w-md">

        <Search
          size={19}
          className="absolute left-4 top-3.5 text-slate-400"
        />

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search departments..."
          className={`${inputClass} pl-11`}
        />

      </div>

      {/* Department Cards */}

      {loading ? (

        <div className="flex justify-center py-20">

          <div className="w-11 h-11 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />

        </div>

      ) : filteredDepartments.length === 0 ? (

        <div className={`rounded-3xl p-16 text-center ${cardClass}`}>

          <Building2
            size={60}
            className="mx-auto text-slate-300"
          />

          <h2 className="text-xl font-bold mt-5">
            No departments found
          </h2>

          <p className="text-slate-400 mt-2">
            Create a department or change your search.
          </p>

        </div>

      ) : (

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">

          {filteredDepartments.map((item, index) => (

            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4 }}
              className={`rounded-3xl border shadow-sm hover:shadow-lg p-6 ${cardClass}`}
            >

              <div className="flex items-center justify-between">

                <div className={`p-4 rounded-2xl ${
                  colors[index % colors.length]
                }`}>

                  <Building2 size={27} />

                </div>

                {canManage && (

                  <div className="flex gap-2">

                    <button
                      title="Edit Department"
                      onClick={() =>
                        openDepartment(item, "form")
                      }
                      className="p-2 rounded-lg bg-blue-100 text-blue-600"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      title="Delete Department"
                      onClick={() => deleteDepartment(item)}
                      className="p-2 rounded-lg bg-red-100 text-red-600"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>

                )}

              </div>

              <h2 className="text-xl font-bold mt-5">
                {item.name}
              </h2>

              <p className="text-sm text-slate-400 mt-2 min-h-12 break-words">

                {item.description || "No description provided"}

              </p>

              <div className="flex items-center justify-between mt-5">

                <span className="text-sm text-slate-400">
                  Department Head
                </span>

                <span className="text-sm font-semibold">
                  {item.head?.name || "Not assigned"}
                </span>

              </div>

              <div className="flex items-center justify-between mt-4">

                <span className="text-sm text-slate-400">
                  Total Employees
                </span>

                <span className="font-bold text-blue-500">
                  {item.employeeCount}
                </span>

              </div>

              <div className="flex gap-3 mt-6">

                <button
                  onClick={() =>
                    openDepartment(item, "members")
                  }
                  className="flex items-center justify-center gap-2 bg-blue-100 text-blue-700 rounded-xl flex-1 py-3 text-sm font-semibold"
                >

                  <Users size={17} />

                  Members

                </button>

                {canManage && (

                  <button
                    onClick={() => {
                      setSelected(item)
                      setModal("assign")
                    }}
                    className="flex items-center justify-center gap-2 bg-blue-600 text-white rounded-xl flex-1 py-3 text-sm font-semibold"
                  >

                    <UserPlus size={17} />

                    Assign

                  </button>

                )}

              </div>

            </motion.div>

          ))}

        </div>

      )}

      {/* Modal */}

      {modal && (

        <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-5">

          <div className={`rounded-3xl p-7 w-full max-w-lg max-h-[90vh] overflow-y-auto ${cardClass}`}>

            <div className="flex items-center justify-between mb-6">

              <h2 className="font-bold text-xl">

                {modal === "form"
                  ? selected
                    ? "Edit Department"
                    : "Add Department"
                  : modal === "assign"
                  ? "Assign Employee"
                  : `${selected?.name} Members`}

              </h2>

              <button
                onClick={closeModal}
                disabled={saving}
                aria-label="Close"
              >
                <X size={23} />
              </button>

            </div>

            {modal === "form" && (

              <form
                onSubmit={saveDepartment}
                className="space-y-5"
              >

                <input
                  placeholder="Department Name"
                  className={inputClass}
                  value={form.name}
                  maxLength={80}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value
                    })
                  }
                  required
                />

                <textarea
                  rows={4}
                  placeholder="Department Description"
                  value={form.description}
                  className={inputClass}
                  maxLength={500}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      description: e.target.value
                    })
                  }
                />

                {selected && (

                  <label className="block">

                    <span className="block mb-2 text-sm">
                      Department Head
                    </span>

                    <select
                      className={inputClass}
                      value={form.head}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          head: e.target.value
                        })
                      }
                    >

                      <option value="">
                        No department head
                      </option>

                      {members
                        .filter((member) => member.isActive)
                        .map((member) => (

                          <option
                            key={member._id}
                            value={member._id}
                          >

                            {member.name} ({member.employeeId})

                          </option>

                        ))}

                    </select>

                  </label>

                )}

                <button
                  disabled={saving}
                  className="w-full bg-blue-600 text-white rounded-xl py-3 font-semibold disabled:opacity-50"
                >

                  {saving
                    ? "Saving..."
                    : "Save Department"}

                </button>

              </form>

            )}

            {modal === "assign" && (

              <form
                onSubmit={assignEmployee}
                className="space-y-5"
              >

                <p className="text-sm text-slate-400">

                  Assign or transfer employee to{" "}
                  {selected.name}

                </p>

                <input
                  placeholder="Employee ID e.g. VN002"
                  value={employeeId}
                  onChange={(e) =>
                    setEmployeeId(
                      e.target.value.toUpperCase()
                    )
                  }
                  className={inputClass}
                  required
                />

                <button
                  disabled={saving}
                  className="w-full bg-blue-600 text-white rounded-xl py-3 font-semibold disabled:opacity-50"
                >

                  {saving ? "Assigning..." : "Assign Employee"}

                </button>

              </form>

            )}

            {modal === "members" && (

              <div className="space-y-4">

                {members.length === 0 && (

                  <p className="text-slate-400 text-center py-8">
                    No employees assigned
                  </p>

                )}

                {members.map((member) => (

                  <div
                    key={member._id}
                    className="flex justify-between gap-3 items-center border-b border-slate-200 py-3"
                  >

                    <div>

                      <p className="font-semibold">
                        {member.name}
                      </p>

                      <p className="text-xs text-slate-400">
                        {member.designation || member.role}
                      </p>

                    </div>

                    <span className="text-sm font-semibold text-blue-500">

                      {member.employeeId}

                    </span>

                  </div>

                ))}

              </div>

            )}

          </div>

        </div>

      )}

    </div>

  )
}

export default Departments