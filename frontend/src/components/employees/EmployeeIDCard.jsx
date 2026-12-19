import { BadgeCheck } from "lucide-react"

function EmployeeIDCard({ user }) {

  return (

    <div className="max-w-sm w-full mx-auto">

      <div className="relative overflow-hidden rounded-3xl shadow-xl bg-white border border-slate-100">

        {/* Blue Header */}

        <div className="relative bg-gradient-to-br from-[#002B5B] to-[#0066CC] pt-6 pb-16 text-center text-white">

          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full border-[25px] border-white/10" />

          <div className="relative flex items-center justify-center gap-3">

            <img
              src="/vividnex-logo.jpeg"
              alt="VividNex"
              className="w-14 h-14 object-contain rounded-xl"
            />

            <div className="text-left">

              <h2 className="text-2xl font-bold">
                VividNex
              </h2>

              <p className="text-[10px] tracking-wider text-blue-100">
                Inspiring Digital Excellence
              </p>

            </div>

          </div>

        </div>

        {/* Profile Photo */}

        <div className="relative -mt-13 flex justify-center">

          {user.profilePhoto ? (

            <img
              src={user.profilePhoto}
              alt={user.name}
              className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-lg"
            />

          ) : (

            <div className="w-28 h-28 rounded-full border-4 border-white shadow-lg bg-blue-100 text-blue-700 flex items-center justify-center text-4xl font-bold">

              {user.name.charAt(0).toUpperCase()}

            </div>

          )}

        </div>

        {/* Employee Details */}

        <div className="p-6 text-center text-slate-800">

          <h2 className="text-2xl font-bold">

            {user.name}

          </h2>

          <p className="text-blue-600 font-medium mt-1">

            {user.designation || user.role}

          </p>

          <div className="inline-flex gap-2 items-center rounded-full bg-green-100 text-green-700 text-xs px-4 py-2 mt-4 font-semibold">

            <BadgeCheck size={16} />

            Active Employee

          </div>

          <div className="mt-6 text-left space-y-4">

            <div className="flex justify-between gap-3">

              <span className="text-sm text-slate-400">
                Employee ID
              </span>

              <span className="font-bold text-sm">
                {user.employeeId}
              </span>

            </div>

            <div className="flex justify-between gap-3">

              <span className="text-sm text-slate-400">
                Department
              </span>

              <span className="font-semibold text-sm">
                {user.department || "Unassigned"}
              </span>

            </div>

            <div className="flex justify-between gap-3">

              <span className="text-sm text-slate-400">
                Employment
              </span>

              <span className="font-semibold text-sm">
                {user.employmentType || "Full Time"}
              </span>

            </div>

          </div>

        </div>

        {/* Footer */}

        <div className="bg-[#002B5B] text-center py-3 text-white text-xs tracking-[3px]">

          DIGITAL EMPLOYEE ID

        </div>

      </div>

    </div>

  )
}

export default EmployeeIDCard