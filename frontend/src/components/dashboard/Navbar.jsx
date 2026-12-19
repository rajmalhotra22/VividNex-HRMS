import { navigation } from "./navigation"
import NotificationBell from "./NotificationBell"
import { useState, useEffect, useRef } from "react"

import { Menu, Search, Moon, Sun, ChevronDown, User, Settings, LogOut } from "lucide-react"

function Navbar({
  user,
  darkMode,
  setDarkMode,
  setMobileOpen,
  handleLogout,
  setActiveMenu,
  activeMenu,
}) {
  const [profileOpen, setProfileOpen] = useState(false)
  const [search, setSearch] = useState("")

  const initials = user.name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  const groups = navigation(user)
  const menus = [
    ...groups.flatMap((group) => group.items.map((item) => item.name)),
    "My Profile",
    ...(user.role === "Admin" ? ["User Management"] : []),
  ]
  const section =
    groups.find((group) => group.items.some((item) => item.name === activeMenu))?.title || "Account"
  const input = useRef(null)
  useEffect(() => {
    function keys(event) {
      if (event.key === "Escape") {
        setSearch("")
        setProfileOpen(false)
      }
      if ((event.ctrlKey || event.metaKey) && event.key === "k") {
        event.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener("keydown", keys)
    return () => window.removeEventListener("keydown", keys)
  }, [])
  const results = search.trim()
    ? menus.filter((item) => item.toLowerCase().includes(search.toLowerCase()))
    : []

  return (
    <header
      className={`
      sticky top-0 z-30 h-18 px-3 md:px-8
      flex items-center justify-between gap-4 border-b
      ${
        darkMode
          ? "bg-[#111C30] border-slate-700 text-white"
          : "bg-white border-slate-100 text-slate-800"
      }
    `}
    >
      <div className="flex min-w-0 items-center gap-3">
        <button id="open-dashboard-menu" aria-controls="dashboard-navigation" onClick={() => setMobileOpen(true)} className="lg:hidden" aria-label="Open menu">
          <Menu size={25} />
        </button>

        <div className="min-w-0">
          <p className="hidden text-xs font-medium text-blue-600 dark:text-blue-300 sm:block">
            {user.role} / {section}
          </p>
          <h2 className="truncate text-base md:text-lg font-bold">{activeMenu}</h2>
        </div>
      </div>

      {/* Search */}

      <div className="relative hidden md:block w-72">
        <Search size={18} className="absolute left-4 top-3.5 text-slate-400" />

        <input
          type="text"
          ref={input}
          aria-label="Search modules"
          onKeyDown={(e) => {
            if (e.key === "Enter" && results.length) {
              setActiveMenu(results[0])
              setSearch("")
            }
          }}
          placeholder="Find a module    ⌘ / Ctrl K"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`
            w-full pl-11 pr-4 py-3 rounded-xl
            text-sm border focus:border-blue-500
            ${darkMode ? "bg-slate-800 border-slate-700" : "bg-slate-50 border-slate-100"}
          `}
        />

        {search.trim() && (
          <div
            className={`
            absolute top-14 w-full max-h-[65vh] overflow-auto rounded-xl shadow-xl p-2
            ${darkMode ? "bg-slate-800" : "bg-white"}
          `}
          >
            {results.length > 0 ? (
              results.map((item) => (
                <button
                  key={item}
                  onClick={() => {
                    setActiveMenu(item)
                    setSearch("")
                  }}
                  className="block w-full text-left p-3 text-sm rounded-lg hover:bg-blue-500/10"
                >
                  {item}
                </button>
              ))
            ) : (
              <p className="p-3 text-sm text-slate-400">No results found</p>
            )}
          </div>
        )}
      </div>

      {/* Right Section */}

      <div className="flex items-center gap-3 md:gap-5">
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 rounded-xl hover:bg-blue-500/10"
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun size={22} className="text-yellow-400" /> : <Moon size={22} />}
        </button>

        <NotificationBell key={user._id} navigate={setActiveMenu} />

        {/* Profile */}

        <div className="relative">
          <button onClick={() => setProfileOpen(!profileOpen)} className="flex items-center gap-3">
            {user.profilePhoto ? (
              <img
                src={user.profilePhoto}
                alt="Profile"
                className="w-11 h-11 rounded-full object-cover"
              />
            ) : (
              <div className="w-11 h-11 bg-gradient-to-br from-blue-500 to-indigo-700 rounded-full flex items-center justify-center text-white font-bold">
                {initials}
              </div>
            )}

            <div className="hidden xl:block text-left">
              <p className="font-semibold text-sm">{user.name}</p>

              <p className="text-xs text-slate-400">{user.role}</p>
            </div>

            <ChevronDown size={17} className="hidden sm:block" />
          </button>

          {profileOpen && (
            <div
              className={`
              absolute right-0 top-14 w-52 rounded-2xl
              shadow-xl p-2 border
              ${darkMode ? "bg-slate-800 border-slate-700" : "bg-white border-slate-100"}
            `}
            >
              <button
                onClick={() => {
                  setActiveMenu("My Profile")
                  setProfileOpen(false)
                }}
                className="flex items-center gap-3 w-full p-3 hover:bg-blue-500/10 rounded-xl text-sm"
              >
                <User size={18} />
                My Profile
              </button>

              <button
                onClick={() => {
                  setActiveMenu("Settings")
                  setProfileOpen(false)
                }}
                className="flex items-center gap-3 w-full p-3 hover:bg-blue-500/10 rounded-xl text-sm"
              >
                <Settings size={18} />
                Settings
              </button>

              <button
                onClick={handleLogout}
                className="flex items-center gap-3 w-full p-3 hover:bg-red-500/10 text-red-500 rounded-xl text-sm"
              >
                <LogOut size={18} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Navbar
