import {
  Users,
  Building2,
  UserCheck,
  UserPlus,
  CalendarDays,
  Wallet
} from "lucide-react"

import { motion } from "framer-motion"

import { formatMoney } from "../../utils/payrollUtils"

function StatsCards({
  stats,
  leaveStats,
  payrollStats,
  darkMode
}) {
  const cards = [
    {
      title: "Total Employees",
      value: stats?.totalEmployees ?? "—",
      subtitle: "Across all departments",
      icon: Users,
      color: "#2563EB"
    },
    {
      title: "Departments",
      value: stats?.totalDepartments ?? "—",
      subtitle: "Company departments",
      icon: Building2,
      color: "#9333EA"
    },
    {
      title: "Active Employees",
      value: stats?.activeEmployees ?? "—",
      subtitle: "Active accounts",
      icon: UserCheck,
      color: "#10B981"
    },
    {
      title: "Pending Activation",
      value: stats?.pendingEmployees ?? "—",
      subtitle: "Awaiting activation",
      icon: UserPlus,
      color: "#F43F5E"
    },
    {
      title: "On Leave",
      value: leaveStats?.onLeaveToday ?? "—",
      subtitle: "Approved leaves today",
      icon: CalendarDays,
      color: "#F97316"
    },
    {
      title: "Monthly Payroll",
      value: payrollStats
        ? formatMoney(payrollStats.monthlyExpenses)
        : "—",
      subtitle: "Current month net salary",
      icon: Wallet,
      color: "#0891B2"
    }
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-5">
      {cards.map((card, index) => {
        const Icon = card.icon

        return (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ y: -4 }}
            style={{ borderLeftColor: card.color }}
            className={`p-5 rounded-2xl border border-l-4 shadow-sm
            ${
              darkMode
                ? "bg-[#152238] border-slate-700 text-white"
                : "bg-white border-slate-100 text-slate-800"
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                style={{
                  backgroundColor: `${card.color}18`,
                  color: card.color
                }}
                className="p-3 rounded-2xl"
              >
                <Icon size={22} />
              </div>

              <div
                style={{ backgroundColor: card.color }}
                className="w-2 h-2 rounded-full"
              />
            </div>

            <p className="text-sm opacity-70 mt-5">
              {card.title}
            </p>

            <h2 className="text-2xl font-bold my-1 break-words">
              {card.value}
            </h2>

            <p className="text-xs opacity-60">
              {card.subtitle}
            </p>
          </motion.div>
        )
      })}
    </div>
  )
}

export default StatsCards