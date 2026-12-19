import { useState } from "react"
import { X, UserPlus, Save } from "lucide-react"
import toast from "react-hot-toast"
import api from "../../services/api"

function EmployeeForm({
  employee,
  departments,
  onClose,
  onSuccess,
  darkMode
}) {

  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    name: employee?.name || "",
    email: employee?.email || "",
    phone: employee?.phone || "",
    department: employee?.department || "",
    designation: employee?.designation || "",
    gender: employee?.gender || "",
    dateOfBirth: employee?.dateOfBirth?.slice(0, 10) || "",
    joiningDate:
      employee?.joiningDate?.slice(0, 10) || "",
    employmentType:
      employee?.employmentType || "Full Time",
    salary: employee?.salary ?? "",
    address: employee?.address || "",
    emergencyContact:
      employee?.emergencyContact || ""
  })

  const inputClass = `
    w-full rounded-xl px-4 py-3 border
    text-sm outline-none transition-all
    focus:ring-2 focus:ring-blue-200
    focus:border-blue-500
    ${darkMode
      ? "bg-slate-800 border-slate-600 text-white"
      : "bg-white border-slate-200 text-slate-800"
    }
  `

  function handleChange(e) {
    const { name, value } = e.target

    setForm((prev) => ({
      ...prev,
      [name]: value
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (loading) return

    if (
      form.phone &&
      !/^[0-9]{10}$/.test(form.phone)
    ) {
      toast.error("Enter a valid phone number")
      return
    }

    try {

      setLoading(true)

      const payload = {
        ...form,
        salary: Number(form.salary || 0)
      }

      let response

      if (employee) {

        response = await api.put(
          `/employees/${employee._id}`,
          payload
        )

      } else {

        response = await api.post(
          "/employees",
          payload
        )
      }

      if (!employee && response.data.emailSent !== true) {
        toast("Employee created, but email delivery was not confirmed.", { icon: "⚠️" })
      } else {
        toast.success(response.data.message)
      }

      onSuccess(response.data)

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to save employee"
      )

    } finally {

      setLoading(false)

    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
    >

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Employee form"
        className={`
          w-full max-w-3xl max-h-[90vh]
          overflow-y-auto rounded-3xl shadow-2xl
          ${darkMode
            ? "bg-[#152238] text-white"
            : "bg-white text-slate-800"
          }
        `}
      >

        {/* Header */}

        <div className={`
          sticky top-0 z-10 flex justify-between
          items-center px-7 py-5 border-b
          ${darkMode
            ? "bg-[#152238] border-slate-700"
            : "bg-white border-slate-100"
          }
        `}>

          <div className="flex items-center gap-3">

            <div className="bg-blue-100 p-3 rounded-xl">
              <UserPlus
                size={24}
                className="text-blue-600"
              />
            </div>

            <div>
              <h2 className="text-xl font-bold">

                {employee
                  ? "Edit Employee"
                  : "Add New Employee"}

              </h2>

              <p className="text-xs text-slate-400">

                {employee
                  ? employee.employeeId
                  : "Employee ID will be generated automatically"}

              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
            className="p-2 rounded-xl hover:bg-red-100 hover:text-red-600"
          >
            <X size={23} />
          </button>

        </div>

        {/* Form */}

        <form
          onSubmit={handleSubmit}
          className="p-7 space-y-7"
        >

          <div>

            <h3 className="font-semibold text-blue-500 mb-5">
              Personal Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Full Name *
                </span>

                <input
                  name="name"
                  placeholder="Enter full name"
                  value={form.name}
                  onChange={handleChange}
                  className={inputClass}
                  maxLength={100}
                  required
                />

              </label>

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Email Address *
                </span>

                <input
                  type="email"
                  name="email"
                  placeholder="Enter email address"
                  value={form.email}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />

              </label>

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Phone Number
                </span>

                <input
                  type="tel"
                  name="phone"
                  placeholder="10-digit mobile number"
                  value={form.phone}
                  onChange={handleChange}
                  className={inputClass}
                  maxLength={10}
                  pattern="[0-9]{10}"
                />

              </label>

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Gender
                </span>

                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className={inputClass}
                >

                  <option value="">Select Gender</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                  <option>Prefer not to say</option>

                </select>

              </label>

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Date of Birth
                </span>

                <input
                  type="date"
                  name="dateOfBirth"
                  value={form.dateOfBirth}
                  onChange={handleChange}
                  className={inputClass}
                />

              </label>

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Emergency Contact
                </span>

                <input
                  type="tel"
                  name="emergencyContact"
                  value={form.emergencyContact}
                  onChange={handleChange}
                  placeholder="Emergency contact"
                  className={inputClass}
                />

              </label>

            </div>

          </div>

          {/* Employment Details */}

          <div>

            <h3 className="font-semibold text-blue-500 mb-5">
              Employment Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Department *
                </span>

                <select
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >

                  <option value="">
                    Select Department
                  </option>

                  {form.department && !departments.includes(form.department) && (
                    <option value={form.department}>{form.department}</option>
                  )}
                  {departments.map((department) => (

                    <option
                      key={department}
                      value={department}
                    >
                      {department}
                    </option>

                  ))}

                </select>

              </label>

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Designation *
                </span>

                <input
                  name="designation"
                  placeholder="React Developer"
                  value={form.designation}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />

              </label>

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Joining Date *
                </span>

                <input
                  type="date"
                  name="joiningDate"
                  value={form.joiningDate}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />

              </label>

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Employment Type
                </span>

                <select
                  name="employmentType"
                  value={form.employmentType}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option>Full Time</option>
                  <option>Part Time</option>
                  <option>Intern</option>
                  <option>Contract</option>
                </select>

              </label>

              <label className="space-y-2">

                <span className="text-sm font-medium">
                  Monthly Salary (₹)
                </span>

                <input
                  type="number"
                  name="salary"
                  placeholder="Enter monthly salary"
                  value={form.salary}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  className={inputClass}
                />

              </label>

            </div>

          </div>

          <label className="block space-y-2">

            <span className="text-sm font-medium">
              Residential Address
            </span>

            <textarea
              name="address"
              rows={3}
              placeholder="Enter address"
              value={form.address}
              onChange={handleChange}
              className={inputClass}
            />

          </label>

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
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl disabled:opacity-50"
            >

              <Save size={18} />

              {loading
                ? "Saving..."
                : employee
                ? "Update Employee"
                : "Add Employee"}

            </button>

          </div>

        </form>

      </div>

    </div>
  )
}

export default EmployeeForm