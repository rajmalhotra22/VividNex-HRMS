import {
  UserCheck,
  UserX,
  Clock,
  CalendarDays,
  Timer,
  Coffee
} from "lucide-react"

import { motion } from "framer-motion"

function formatHours(seconds = 0) {

  const hours = Math.floor(seconds / 3600)

  const minutes = Math.floor(
    (seconds % 3600) / 60
  )

  return `${hours}h ${minutes}m`
}

function AttendanceStats({ summary, darkMode }) {

  const cards = [
    {
      title: "Present Days",
      value: summary?.present || 0,
      icon: UserCheck,
      color: "text-emerald-600",
      background: "bg-emerald-100"
    },
    {
      title: "Absent Days",
      value: summary?.absent || 0,
      icon: UserX,
      color: "text-red-600",
      background: "bg-red-100"
    },
    {
      title: "Half Days",
      value: summary?.halfDay || 0,
      icon: CalendarDays,
      color: "text-purple-600",
      background: "bg-purple-100"
    },
    {
      title: "Late Arrivals",
      value: summary?.late || 0,
      icon: Clock,
      color: "text-orange-600",
      background: "bg-orange-100"
    },
    {
      title: "Working Hours",
      value: formatHours(
        summary?.totalWorkingSeconds
      ),
      icon: Timer,
      color: "text-blue-600",
      background: "bg-blue-100"
    },
    {
      title: "Break Time",
      value: formatHours(
        summary?.totalBreakSeconds
      ),
      icon: Coffee,
      color: "text-cyan-600",
      background: "bg-cyan-100"
    }
  ]

  return (

    <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-4">

      {cards.map((item, index) => {

        const Icon = item.icon

        return (

          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ y: -4 }}
            className={`
              rounded-2xl p-5 border shadow-sm
              hover:shadow-lg transition-shadow
              ${darkMode
                ? "bg-[#152238] border-slate-700"
                : "bg-white border-slate-100"
              }
            `}
          >

            <div className={`w-fit rounded-xl p-3 ${item.background}`}>

              <Icon
                size={24}
                className={item.color}
              />

            </div>

            <h2 className="text-2xl font-bold mt-4">

              {item.value}

            </h2>

            <p className="mt-1 text-sm text-slate-400">

              {item.title}

            </p>

          </motion.div>

        )
      })}

    </div>

  )
}

export default AttendanceStats