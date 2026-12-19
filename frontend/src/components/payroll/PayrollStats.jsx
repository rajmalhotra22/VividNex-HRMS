import {
  Wallet,
  CircleCheck,
  Clock3,
  Users
} from "lucide-react"

import { formatMoney } from "../../utils/payrollUtils"

function PayrollStats({ summary, darkMode }) {
  const cards = [
    {
      title: "Total Payroll",
      value: formatMoney(summary?.totalExpenses),
      icon: Wallet,
      color: "bg-blue-100 text-blue-600",
      border: "border-l-blue-500"
    },
    {
      title: "Salary Paid",
      value: formatMoney(summary?.paidAmount),
      icon: CircleCheck,
      color: "bg-emerald-100 text-emerald-600",
      border: "border-l-emerald-500"
    },
    {
      title: "Pending Payment",
      value: formatMoney(summary?.pendingAmount),
      icon: Clock3,
      color: "bg-orange-100 text-orange-600",
      border: "border-l-orange-500"
    },
    {
      title: "Salary Records",
      value: summary?.totalEmployees ?? 0,
      icon: Users,
      color: "bg-violet-100 text-violet-600",
      border: "border-l-violet-500"
    }
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
      {cards.map((card) => {
        const Icon = card.icon

        return (
          <div
            key={card.title}
            className={`rounded-2xl border border-l-4 p-5 shadow-sm
            transition hover:-translate-y-1 hover:shadow-md
            ${card.border}
            ${
              darkMode
                ? "bg-[#152238] border-y-slate-700 border-r-slate-700 text-white"
                : "bg-white border-y-slate-100 border-r-slate-100 text-slate-800"
            }`}
          >
            <div className="flex items-center justify-between">
              <div
                className={`w-12 h-12 rounded-2xl
                flex items-center justify-center ${card.color}`}
              >
                <Icon size={24} />
              </div>
            </div>

            <p className="text-sm mt-5 opacity-70">
              {card.title}
            </p>

            <h2 className="text-2xl font-bold mt-1 break-words">
              {card.value}
            </h2>
          </div>
        )
      })}
    </div>
  )
}

export default PayrollStats