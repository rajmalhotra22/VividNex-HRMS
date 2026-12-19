import {
  CalendarDays,
  Sparkles,
  ArrowUpRight
} from "lucide-react"

import { motion } from "framer-motion"

function WelcomeBanner({ user, setActiveMenu }) {
  const hour = new Date().getHours()

  const greeting =
    hour < 12
      ? "Good Morning"
      : hour < 17
      ? "Good Afternoon"
      : "Good Evening"

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden bg-gradient-to-r from-[#102541] via-[#164686] to-[#1b5db3] rounded-2xl px-6 py-5 text-white shadow-sm"
    >

      {/* Background Design */}

      <div className="absolute -right-20 -top-40 w-96 h-96 border-[45px] border-white/10 rounded-full"></div>

      <div className="absolute right-32 -bottom-44 w-80 h-80 border-[35px] border-white/10 rounded-full"></div>

      <div className="absolute top-8 right-72 w-5 h-5 bg-white/20 rounded-full"></div>

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">

        <div>

          <div className="flex items-center gap-2 mb-2 text-blue-100 text-sm">

            <CalendarDays size={17} />

            {today}

          </div>

          <h1 className="text-2xl md:text-3xl font-bold">

            {greeting}, {user.name.split(" ")[0]}

          </h1>



          <button
            onClick={() => setActiveMenu("My Profile")}
            className="flex items-center gap-2 mt-3 bg-white text-blue-700 text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-blue-50"
          >

            View My Profile

            <ArrowUpRight size={17} />

          </button>

        </div>

        <div className="hidden md:flex items-center gap-4 bg-white/15 border border-white/20 backdrop-blur-md rounded-2xl px-6 py-5">

          <div className="bg-white/20 p-3 rounded-xl">

            <Sparkles size={30} />

          </div>

          <div>

            <p className="text-xs text-blue-100">
              Signed in as
            </p>

            <h3 className="text-xl font-bold">
              {user.role}
            </h3>

            <p className="text-xs text-blue-100 mt-1">
              {user.employeeId}
            </p>

          </div>

        </div>

      </div>

    </motion.div>
  )
}

export default WelcomeBanner