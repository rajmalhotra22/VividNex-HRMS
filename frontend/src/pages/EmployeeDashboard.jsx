import {
  CalendarCheck,
  CalendarDays,
  Wallet,
  ClipboardList,
  UserRound,
  GraduationCap,
  Headphones,
  ArrowUpRight
} from "lucide-react"

import { motion } from "framer-motion"

import EmployeeIDCard from "../components/employees/EmployeeIDCard"

function EmployeeDashboard({
  user,
  darkMode,
  setActiveMenu
}) {

  const quickActions = [
    {
      title: "My Attendance",
      menu: "Attendance",
      icon: CalendarCheck,
      color: "bg-blue-100 text-blue-600"
    },
    {
      title: "Apply Leave",
      menu: "Leave Management",
      icon: CalendarDays,
      color: "bg-orange-100 text-orange-600"
    },
    {
      title: "My Payslips",
      menu: "Payroll",
      icon: Wallet,
      color: "bg-green-100 text-green-600"
    },
    {
      title: "My Tasks",
      menu: "Tasks",
      icon: ClipboardList,
      color: "bg-purple-100 text-purple-600"
    },
    {
      title: "My Profile",
      menu: "My Profile",
      icon: UserRound,
      color: "bg-cyan-100 text-cyan-600"
    },
    {
      title: "Learning",
      menu: "Learning",
      icon: GraduationCap,
      color: "bg-pink-100 text-pink-600"
    }
  ]

  const cardClass = `
    rounded-3xl p-6 border shadow-sm
    ${darkMode
      ? "bg-[#152238] border-slate-700 text-white"
      : "bg-white border-slate-100 text-slate-800"
    }
  `

  return (

    <div className="grid grid-cols-1 xl:grid-cols-[1.7fr_1fr] gap-6">

      <div className="space-y-6">

        <div className={cardClass}>

          <h2 className="text-xl font-bold">
            Quick Actions
          </h2>

          <p className="text-sm text-slate-400 mt-1 mb-6">
            Access your employee services.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">

            {quickActions.map((action, index) => {

              const Icon = action.icon

              return (

                <motion.button
                  key={action.title}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06 }}
                  whileHover={{ y: -4 }}
                  onClick={() =>
                    setActiveMenu(action.menu)
                  }
                  className={`
                    p-5 rounded-2xl border text-left
                    hover:shadow-md transition-shadow
                    ${darkMode
                      ? "bg-slate-800 border-slate-700"
                      : "bg-slate-50 border-slate-100"
                    }
                  `}
                >

                  <div className={`w-fit rounded-xl p-3 ${action.color}`}>

                    <Icon size={25} />

                  </div>

                  <div className="flex justify-between items-center mt-5 gap-2">

                    <span className="font-semibold text-sm">
                      {action.title}
                    </span>

                    <ArrowUpRight
                      size={16}
                      className="text-slate-400 shrink-0"
                    />

                  </div>

                </motion.button>

              )
            })}

          </div>

        </div>

        <div className={cardClass}>

          <h2 className="text-xl font-bold mb-6">
            My Employment
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

            <div>

              <p className="text-sm text-slate-400">
                Employee ID
              </p>

              <p className="font-bold mt-2">
                {user.employeeId}
              </p>

            </div>

            <div>

              <p className="text-sm text-slate-400">
                Department
              </p>

              <p className="font-bold mt-2">
                {user.department || "Unassigned"}
              </p>

            </div>

            <div>

              <p className="text-sm text-slate-400">
                Designation
              </p>

              <p className="font-bold mt-2">
                {user.designation || user.role}
              </p>

            </div>

            <div>

              <p className="text-sm text-slate-400">
                Joining Date
              </p>

              <p className="font-bold mt-2">

                {user.joiningDate
                  ? new Date(user.joiningDate)
                      .toLocaleDateString("en-IN")
                  : "Not assigned"}

              </p>

            </div>

          </div>

        </div>

        <div className="bg-gradient-to-r from-indigo-700 to-purple-600 rounded-3xl p-7 text-white">

          <Headphones size={35} />

          <h2 className="text-xl font-bold mt-4">
            Need Help?
          </h2>

          <p className="text-sm text-white/80 mt-2">
            Contact your HR support team.
          </p>

          <button
            onClick={() => setActiveMenu("Helpdesk")}
            className="mt-5 bg-white text-indigo-700 px-5 py-2 rounded-xl font-semibold text-sm"
          >
            Open Helpdesk
          </button>

        </div>

      </div>

      <div className={`${cardClass} h-fit`}>

        <h2 className="text-lg font-bold mb-6">
          My Identity Card
        </h2>

        <EmployeeIDCard user={user} />

      </div>

    </div>

  )
}

export default EmployeeDashboard