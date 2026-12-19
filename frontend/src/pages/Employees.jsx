import { useState, useEffect } from "react"

import {
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  Users,
  Copy,
  X,
  Trash2,
  RefreshCw,
  CheckCircle,
  AlertTriangle
} from "lucide-react"

import toast from "react-hot-toast"
import api from "../services/api"

import EmployeeForm from "../components/employees/EmployeeForm"
import EmployeeDetails from "../components/employees/EmployeeDetails"
import EmployeeTable from "../components/employees/EmployeeTable"

function Employees({ darkMode, user }) {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState("")
  const [department, setDepartment] = useState("All")
  const [status, setStatus] = useState("All")
  const [sort, setSort] = useState("createdAt")

  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [showForm, setShowForm] = useState(false)
  const [editEmployee, setEditEmployee] = useState(null)
  const [viewEmployee, setViewEmployee] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const [activation, setActivation] = useState(null)

  const [refresh, setRefresh] = useState(0)
  const [deleting, setDeleting] = useState(false)

  const [departments, setDepartments] = useState([
    "Development",
    "Human Resources",
    "Marketing",
    "Finance",
    "Design",
    "Operations",
    "Sales",
    "IT Support",
    "Management",
    "Quality Assurance",
    "Unassigned"
  ])

  useEffect(() => {
    const controller = new AbortController()
    api.get("/departments", { signal: controller.signal })
      .then(({ data }) => {
        const names = data.departments.map((item) => item.name)
        setDepartments((current) => [...new Set([...current, ...names])])
      })
      .catch(() => {
        if (!controller.signal.aborted) toast.error("Unable to load department names")
      })
    return () => controller.abort()
  }, [])

  const cardClass = darkMode
    ? "bg-[#152238] border-slate-700 text-white"
    : "bg-white border-slate-100 text-slate-800"

  const inputClass = `
    rounded-xl border text-sm px-4 py-3 outline-none
    focus:border-blue-500
    ${
      darkMode
        ? "bg-slate-800 border-slate-700 text-white"
        : "bg-white border-slate-200 text-slate-700"
    }
  `

  // Fetch Employees

  useEffect(() => {
    const controller = new AbortController()

    async function fetchEmployees() {
      try {
        setLoading(true)

        const response = await api.get("/employees", {
          params: {
            search,
            department,
            status,
            sort,
            order: sort === "createdAt" ? "desc" : "asc",
            page,
            limit: 10
          },
          signal: controller.signal
        })

        setEmployees(response.data.employees)
        setTotal(response.data.total)

        setTotalPages(
          Math.max(1, response.data.totalPages)
        )

      } catch (error) {
        if (!controller.signal.aborted) {
          toast.error(
            error.response?.data?.message ||
            "Unable to load employees"
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    const timer = setTimeout(fetchEmployees, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }

  }, [
    search,
    department,
    status,
    page,
    sort,
    refresh
  ])

  // View Employee

  async function handleView(id) {
    try {
      const response = await api.get(
        `/employees/${id}`
      )

      setViewEmployee(response.data.employee)

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to load employee"
      )
    }
  }

  // Edit Employee

  async function handleEdit(id) {
    try {
      const response = await api.get(
        `/employees/${id}`
      )

      setEditEmployee(response.data.employee)
      setShowForm(true)

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to edit employee"
      )
    }
  }

  // Delete Employee

  async function confirmDelete() {
    if (!deleteTarget || deleting) return

    try {
      setDeleting(true)

      const response = await api.delete(
        `/employees/${deleteTarget._id}`
      )

      toast.success(response.data.message)

      setDeleteTarget(null)
      setPage(1)
      setRefresh((prev) => prev + 1)

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to delete employee"
      )
    } finally {
      setDeleting(false)
    }
  }

  // Employee Creation or Update Success

  function handleSuccess(data) {
    setShowForm(false)
    setEditEmployee(null)

    if (data?.activationLink) {
      setActivation(data)
    }

    setPage(1)
    setRefresh((prev) => prev + 1)
  }

  // Copy Activation Link

  async function copyLink() {
    if (!activation?.activationLink) return

    try {
      await navigator.clipboard.writeText(
        activation.activationLink
      )

      toast.success("Activation link copied")

    } catch {
      toast.error("Please copy the link manually")
    }
  }

  return (
    <div className="space-y-6">

      {/* Page Heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <div className="flex items-center gap-3">

            <h1 className="text-2xl font-bold">
              Employee Directory
            </h1>

            <span className="bg-blue-100 text-blue-700 text-xs font-bold rounded-full px-3 py-1">
              {total}
            </span>

          </div>

          <p className="text-sm text-slate-400 mt-2">
            Manage your workforce and employee records.
          </p>

        </div>

        {["Admin", "HR"].includes(user.role) && (

          <button
            onClick={() => {
              setEditEmployee(null)
              setShowForm(true)
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 shadow-lg shadow-blue-500/20"
          >
            <Plus size={20} />
            Add Employee
          </button>

        )}

      </div>

      {/* Employee Table Container */}

      <div
        className={`
          rounded-3xl border shadow-sm overflow-hidden
          ${cardClass}
        `}
      >

        {/* Search and Filters */}

        <div className="p-5 flex flex-wrap items-center gap-3">

          <div className="relative flex-1 min-w-[200px]">

            <Search
              size={19}
              className="absolute top-3.5 left-4 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search name, email or ID..."
              aria-label="Search employees"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className={`${inputClass} w-full pl-11`}
            />

          </div>

          <select
            aria-label="Department"
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value)
              setPage(1)
            }}
            className={inputClass}
          >

            <option value="All">
              All Departments
            </option>

            {departments.map((item) => (
              <option key={item}>
                {item}
              </option>
            ))}

          </select>

          <select
            aria-label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className={inputClass}
          >

            <option value="All">All Status</option>
            <option>Active</option>
            <option>Inactive</option>
            <option>Pending</option>

          </select>

          <select
            aria-label="Sort employees"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              setPage(1)
            }}
            className={inputClass}
          >

            <option value="createdAt">Newest First</option>
            <option value="name">Name A-Z</option>
            <option value="employeeId">Employee ID</option>
            <option value="department">Department</option>
            <option value="joiningDate">Joining Date</option>

          </select>

          <button
            onClick={() => setRefresh((prev) => prev + 1)}
            className="p-3 bg-blue-100 text-blue-700 rounded-xl"
            aria-label="Refresh employees"
          >
            <RefreshCw size={19} />
          </button>

        </div>

        {/* Employee Table */}

        {loading ? (

          <div className="flex justify-center py-24">

            <div className="h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />

          </div>

        ) : (

          <EmployeeTable
            employees={employees}
            darkMode={darkMode}
            user={user}
            onView={handleView}
            onEdit={handleEdit}
            onDelete={setDeleteTarget}
          />

        )}

        {/* Pagination */}

        <div className="flex flex-wrap justify-between items-center gap-4 p-5">

          <p className="text-sm text-slate-400">

            Showing {total === 0 ? 0 : (page - 1) * 10 + 1}
            {" – "}
            {Math.min(page * 10, total)}
            {" of "}
            {total} employees

          </p>

          <div className="flex items-center gap-3">

            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="p-2 rounded-lg border border-slate-300 disabled:opacity-30"
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="text-sm font-medium">
              {page} / {totalPages}
            </span>

            <button
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="p-2 rounded-lg border border-slate-300 disabled:opacity-30"
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>

          </div>

        </div>

      </div>

      {/* Employee Form */}

      {showForm && (

        <EmployeeForm
          departments={departments}
          employee={editEmployee}
          darkMode={darkMode}
          onClose={() => {
            setShowForm(false)
            setEditEmployee(null)
          }}
          onSuccess={handleSuccess}
        />

      )}

      {/* View Employee */}

      {viewEmployee && (

        <EmployeeDetails
          employee={viewEmployee}
          darkMode={darkMode}
          onClose={() => setViewEmployee(null)}
        />

      )}

      {/* Delete Confirmation */}

      {deleteTarget && (

        <div className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-4">

          <div
            className={`rounded-3xl p-7 max-w-md w-full ${cardClass}`}
          >

            <div className="bg-red-100 text-red-600 rounded-full w-14 h-14 flex items-center justify-center">

              <Trash2 size={26} />

            </div>

            <h2 className="text-xl font-bold mt-5">
              Remove Employee?
            </h2>

            <p className="text-sm text-slate-400 mt-3 leading-6">

              Are you sure you want to remove{" "}
              <strong>{deleteTarget.name}</strong>?
              Their login access will be disabled.

            </p>

            <div className="flex justify-end gap-3 mt-7">

              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-5 py-3 rounded-xl border border-slate-300"
              >
                Cancel
              </button>

              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="px-5 py-3 rounded-xl bg-red-600 text-white disabled:opacity-50"
              >
                {deleting ? "Removing..." : "Remove"}
              </button>

            </div>

          </div>

        </div>

      )}

      {/* Account Activation Details */}

      {activation && (

        <div className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center p-4">

          <div
            className={`rounded-3xl p-7 max-w-lg w-full max-h-[90vh] overflow-y-auto ${cardClass}`}
          >

            <div className="flex justify-between items-center">

              <div className="bg-green-100 text-green-600 rounded-xl p-3">

                <Users size={26} />

              </div>

              <button
                onClick={() => setActivation(null)}
                aria-label="Close activation details"
              >
                <X size={23} />
              </button>

            </div>

            <h2 className="text-xl font-bold mt-5">
              Employee Created Successfully!
            </h2>

            {/* Email Delivery Status */}

            {activation.emailSent === true ? (

              <div
                role="status"
                className={`mt-4 p-4 rounded-xl border flex items-start gap-3 ${
                  darkMode
                    ? "bg-green-900/20 border-green-800 text-green-400"
                    : "bg-green-50 border-green-200 text-green-700"
                }`}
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
                    The activation link and 6-digit OTP
                    were submitted successfully to the
                    email service. Ask the employee to
                    check their inbox or spam folder.
                  </p>

                </div>

              </div>

            ) : (

              <div
                role="alert"
                className={`mt-4 p-4 rounded-xl border flex items-start gap-3 ${
                  darkMode
                    ? "bg-amber-900/20 border-amber-800 text-amber-400"
                    : "bg-amber-50 border-amber-200 text-amber-700"
                }`}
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
                    The employee account has been created.
                    Please regenerate the activation link
                    from the employee directory to send
                    a new activation email and OTP.
                    Do not create another account.
                  </p>

                </div>

              </div>

            )}

            {/* Employee Information */}

            <div
              className={`mt-5 rounded-xl p-4 space-y-3 ${
                darkMode
                  ? "bg-slate-800"
                  : "bg-slate-50"
              }`}
            >

              <p className="text-sm">

                Employee Name:

                <strong className="ml-2">
                  {activation.employee?.name}
                </strong>

              </p>

              <p className="text-sm">

                Employee ID:

                <strong className="text-blue-500 ml-2">
                  {activation.employee?.employeeId}
                </strong>

              </p>

              <p className="text-sm break-all">

                Email:

                <strong className="ml-2">
                  {activation.employee?.email}
                </strong>

              </p>

            </div>

            {/* Activation Validity */}

            <div className="grid grid-cols-2 gap-3 mt-4">

              <div
                className={`rounded-xl p-3 border ${
                  darkMode
                    ? "bg-slate-800 border-slate-700"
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
                className={`rounded-xl p-3 border ${
                  darkMode
                    ? "bg-slate-800 border-slate-700"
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

            {/* Private Activation Link */}

            <p className="text-sm text-slate-400 mt-4">
              Private account activation link.
            </p>

            <input
              readOnly
              value={activation.activationLink}
              aria-label="Activation link"
              className={`${inputClass} w-full mt-3`}
            />

            <button
              onClick={copyLink}
              className="flex items-center justify-center gap-2 mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl"
            >

              <Copy size={18} />

              Copy Activation Link

            </button>

            <p className="text-xs text-amber-500 mt-4 leading-5">

              Share this link privately with the intended
              employee only. The employee must verify
              the OTP received on their registered email
              before activating the account.

            </p>

            <button
              onClick={() => setActivation(null)}
              className={`w-full mt-4 py-3 rounded-xl border font-medium ${
                darkMode
                  ? "border-slate-700 hover:bg-slate-800"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              Done
            </button>

          </div>

        </div>

      )}

    </div>
  )
}

export default Employees