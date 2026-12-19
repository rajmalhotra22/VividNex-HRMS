import {
  X,
  UserRound,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Wallet,
  CalendarDays,
  MapPin,
  BadgeCheck
} from "lucide-react"

function EmployeeDetails({
  employee,
  onClose,
  darkMode
}) {

  const details = [
    {
      label: "Employee ID",
      value: employee.employeeId,
      icon: BadgeCheck
    },
    {
      label: "Email Address",
      value: employee.email,
      icon: Mail
    },
    {
      label: "Phone Number",
      value: employee.phone,
      icon: Phone
    },
    {
      label: "Department",
      value: employee.department,
      icon: Building2
    },
    {
      label: "Designation",
      value: employee.designation,
      icon: Briefcase
    },
    {
      label: "Employment Type",
      value: employee.employmentType,
      icon: Briefcase
    },
    {
      label: "Monthly Salary",
      value:
        employee.salary != null
          ? `₹${Number(employee.salary).toLocaleString("en-IN")}`
          : "Not assigned",
      icon: Wallet
    },
    {
      label: "Joining Date",
      value: employee.joiningDate
        ? new Date(employee.joiningDate)
            .toLocaleDateString("en-IN")
        : "",
      icon: CalendarDays
    },
    {
      label: "Date of Birth",
      value: employee.dateOfBirth
        ? new Date(employee.dateOfBirth)
            .toLocaleDateString("en-IN")
        : "",
      icon: CalendarDays
    },
    {
      label: "Gender",
      value: employee.gender,
      icon: UserRound
    },
    {
      label: "Emergency Contact",
      value: employee.emergencyContact,
      icon: Phone
    },
    {
      label: "Address",
      value: employee.address,
      icon: MapPin
    }
  ]

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[70] flex items-center justify-center p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Employee details"
        className={`
          w-full max-w-2xl max-h-[90vh]
          overflow-y-auto rounded-3xl shadow-2xl
          ${darkMode
            ? "bg-[#152238] text-white"
            : "bg-white text-slate-800"
          }
        `}
      >

        <div className="relative bg-gradient-to-r from-blue-800 to-blue-500 p-8 text-white">

          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-5 right-5 bg-white/20 rounded-full p-2"
          >
            <X size={22} />
          </button>

          <div className="flex items-center gap-5">

            {employee.profilePhoto ? (

              <img
                src={employee.profilePhoto}
                alt={employee.name}
                className="w-20 h-20 rounded-full object-cover border-4 border-white/30"
              />

            ) : (

              <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center text-3xl font-bold">

                {employee.name.charAt(0).toUpperCase()}

              </div>

            )}

            <div>
              <h2 className="text-2xl font-bold">
                {employee.name}
              </h2>

              <p className="text-blue-100 mt-1">
                {employee.designation || employee.role}
              </p>

              <p className="text-sm mt-1">
                {employee.employeeId}
              </p>
            </div>

          </div>

        </div>

        <div className="p-7 grid grid-cols-1 sm:grid-cols-2 gap-6">

          {details.map((item) => {

            const Icon = item.icon

            return (
              <div
                key={item.label}
                className="flex gap-3 items-start"
              >

                <div className="p-2.5 rounded-xl bg-blue-100 text-blue-600">

                  <Icon size={20} />

                </div>

                <div className="min-w-0">

                  <p className="text-xs text-slate-400">
                    {item.label}
                  </p>

                  <p className="font-semibold text-sm mt-1 break-words">
                    {item.value || "Not provided"}
                  </p>

                </div>

              </div>
            )
          })}

        </div>

      </div>

    </div>
  )
}

export default EmployeeDetails