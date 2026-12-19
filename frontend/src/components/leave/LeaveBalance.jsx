import { motion } from "framer-motion"

import {
  Coffee,
  HeartPulse,
  Wallet
} from "lucide-react"

function LeaveBalance({ balances, darkMode }) {

  const styles = {
    "Casual Leave": {
      icon: Coffee,
      color: "#2563EB",
      background: "bg-blue-100"
    },

    "Sick Leave": {
      icon: HeartPulse,
      color: "#EF4444",
      background: "bg-red-100"
    },

    "Paid Leave": {
      icon: Wallet,
      color: "#10B981",
      background: "bg-emerald-100"
    }
  }

  return (

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

      {balances.map((item, index) => {

        const style = Object.hasOwn(styles,item.type) ? styles[item.type] : styles["Paid Leave"]

        if (!style) return null

        const Icon = style.icon

        const radius = 41

        const circumference = 2 * Math.PI * radius

        const percentage =
          item.total > 0
            ? Math.max(
                0,
                Math.min(1, item.available / item.total)
              )
            : 0

        return (

          <motion.div
            key={item.type}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ y: -4 }}
            className={`
              rounded-3xl border shadow-sm
              p-6 overflow-hidden
              ${darkMode
                ? "bg-[#152238] border-slate-700"
                : "bg-white border-slate-100"
              }
            `}
          >

            <div className="flex items-center gap-3">

              <div className={`p-3 rounded-xl ${style.background}`}>

                <Icon
                  size={23}
                  color={style.color}
                />

              </div>

              <h2 className="text-lg font-bold">

                {item.type}

              </h2>

            </div>

            {/* Circular Progress */}

            <div className="relative w-40 h-40 mx-auto my-5">

              <svg
                viewBox="0 0 100 100"
                className="w-full h-full -rotate-90"
              >

                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={
                    darkMode
                      ? "#334155"
                      : "#E2E8F0"
                  }
                  strokeWidth="8"
                />

                <motion.circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={style.color}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{
                    strokeDashoffset: circumference
                  }}
                  animate={{
                    strokeDashoffset:
                      circumference * (1 - percentage)
                  }}
                  transition={{
                    duration: 1.2,
                    ease: "easeOut"
                  }}
                />

              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">

                <h2
                  className="text-4xl font-bold"
                  style={{ color: style.color }}
                >

                  {item.available}

                </h2>

                <p className="text-xs text-slate-400 mt-1">

                  Available Days

                </p>

              </div>

            </div>

            <p className="text-xs mb-2">Earned {item.earned} · Carried {item.carried} · Encashed {item.encashed}</p>
            {/* Details */}

            <div className="grid grid-cols-3 gap-3 text-center">

              <div>

                <h3 className="font-bold text-lg">
                  {item.total}
                </h3>

                <p className="text-xs text-slate-400">
                  Total
                </p>

              </div>

              <div>

                <h3 className="font-bold text-lg text-orange-500">
                  {item.pending}
                </h3>

                <p className="text-xs text-slate-400">
                  Pending
                </p>

              </div>

              <div>

                <h3 className="font-bold text-lg text-emerald-500">
                  {item.used}
                </h3>

                <p className="text-xs text-slate-400">
                  Used
                </p>

              </div>

            </div>

          </motion.div>

        )
      })}

    </div>

  )
}

export default LeaveBalance