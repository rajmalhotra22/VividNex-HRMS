import {
  ClipboardList,
  Clock3,
  Eye,
  CircleCheck,
  AlertTriangle
} from "lucide-react"

import { motion } from "framer-motion"

function TaskStats({ stats, darkMode }) {
  const cards = [
    {
      title: "Total Tasks",
      value: stats?.totalTasks ?? 0,
      icon: ClipboardList,
      color: "#2563EB"
    },
    {
      title: "In Progress",
      value: stats?.inProgress ?? 0,
      icon: Clock3,
      color: "#F59E0B"
    },
    {
      title: "In Review",
      value: stats?.inReview ?? 0,
      icon: Eye,
      color: "#9333EA"
    },
    {
      title: "Completed",
      value: stats?.completed ?? 0,
      icon: CircleCheck,
      color: "#10B981"
    },
    {
      title: "Overdue",
      value: stats?.overdue ?? 0,
      icon: AlertTriangle,
      color: "#EF4444"
    }
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
      {cards.map((card, index) => {
        const Icon = card.icon

        return (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06 }}
            whileHover={{ y: -5 }}
            className={`relative overflow-hidden rounded-3xl
            border shadow-sm p-5
            ${
              darkMode
                ? "bg-[#152238] text-white border-slate-700"
                : "bg-white text-slate-800 border-slate-100"
            }`}
          >
            <div
              className="absolute -right-8 -top-8 w-24 h-24 rounded-full"
              style={{
                backgroundColor: `${card.color}10`
              }}
            />

            <div
              className="w-12 h-12 rounded-2xl
              flex items-center justify-center"
              style={{
                color: card.color,
                backgroundColor: `${card.color}18`
              }}
            >
              <Icon size={23} />
            </div>

            <h2 className="text-3xl font-bold mt-5">
              {card.value}
            </h2>

            <p className="text-sm opacity-60 mt-1">
              {card.title}
            </p>

            <div className="mt-4 h-1 rounded-full bg-slate-200 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: stats?.totalTasks
                    ? `${(card.value / stats.totalTasks) * 100}%`
                    : "0%"
                }}
                transition={{ duration: 0.7 }}
                className="h-full rounded-full"
                style={{
                  backgroundColor: card.color
                }}
              />
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

export default TaskStats