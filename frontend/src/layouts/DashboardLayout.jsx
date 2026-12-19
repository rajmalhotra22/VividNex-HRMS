import { House, Clock, CalendarDays, ListChecks, Bot } from "lucide-react"
import { useState, useEffect } from "react"

import Sidebar from "../components/dashboard/Sidebar"
import Navbar from "../components/dashboard/Navbar"

function DashboardLayout({
  children,
  user,
  handleLogout,
  darkMode,
  setDarkMode,
  activeMenu,
  setActiveMenu,
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    localStorage.setItem("vividnex-theme", darkMode ? "dark" : "light")
  }, [darkMode])

  return (
    <div
      className={`
      min-h-screen transition-colors duration-300
      ${darkMode ? "bg-[#0C1526] text-white" : "bg-[#F3F6FB] text-[#172B4D]"}
    `}
    >
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        activeMenu={activeMenu}
        setActiveMenu={setActiveMenu}
        handleLogout={handleLogout}
        user={user}
      />

      <div
        inert={mobileOpen}
        className={`
        min-h-screen transition-all duration-300
        ${collapsed ? "lg:ml-20" : "lg:ml-64"}
      `}
      >
        <Navbar
          user={user}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          setMobileOpen={setMobileOpen}
          handleLogout={handleLogout}
          activeMenu={activeMenu}
          setActiveMenu={setActiveMenu}
        />

        <main className="p-4 pb-28 md:p-7">{children}</main>
        <nav
          aria-label="Mobile shortcuts"
          className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-slate-300/30 bg-white px-1 py-2 dark:bg-slate-900 md:hidden"
        >
          {[
            ["Dashboard", House, "Home"],
            ["Attendance", Clock, "Time"],
            ["Leave Management", CalendarDays, "Leave"],
            ["Tasks", ListChecks, "Tasks"],
            ["AI Assistant", Bot, "Assistant"],
          ].map(([name, Icon, label]) => (
            <button
              key={name}
              onClick={() => setActiveMenu(name)}
              aria-current={activeMenu === name ? "page" : undefined}
              className="grid min-w-14 justify-items-center gap-1 rounded-lg p-2 text-xs aria-[current=page]:bg-blue-600 aria-[current=page]:text-white"
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}

export default DashboardLayout
