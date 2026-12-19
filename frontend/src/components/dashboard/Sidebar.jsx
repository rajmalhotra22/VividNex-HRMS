import { useEffect, useState, useRef } from "react"
import { LogOut, ChevronLeft, ChevronRight, ChevronDown, X } from "lucide-react"
import { navigation } from "./navigation"
function Sidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
  activeMenu,
  setActiveMenu,
  handleLogout,
  user,
}) {
  const [hidden, setHidden] = useState({})
  const groups = navigation(user)
  const panel = useRef(null)
  useEffect(() => {
    const sidebar = panel.current
    const desktop = window.matchMedia("(min-width: 64rem)")
    function sync() {
      sidebar.inert = !desktop.matches && !mobileOpen
      if (desktop.matches && mobileOpen) setMobileOpen(false)
    }
    sync()
    desktop.addEventListener("change", sync)
    return () => desktop.removeEventListener("change", sync)
  }, [mobileOpen, setMobileOpen])
  useEffect(() => {
    if (!mobileOpen) return
    const drawer = panel.current
    const toggle = document.getElementById("open-dashboard-menu")
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    drawer.querySelector("button")?.focus()
    function handle(e) {
      if (e.key === "Escape") setMobileOpen(false)
      if (e.key !== "Tab") return
      const buttons = Array.from(drawer.querySelectorAll("button:not(:disabled)")).filter(
        (b) => b.getClientRects().length,
      )
      const first = buttons[0],
        last = buttons.at(-1)
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      }
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
    drawer.addEventListener("keydown", handle)
    return () => {
      drawer.removeEventListener("keydown", handle)
      document.body.style.overflow = previous
      toggle?.focus({ preventScroll: true })
    }
  }, [mobileOpen, setMobileOpen])
  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        ref={panel}
        id="dashboard-navigation"
        role={mobileOpen ? "dialog" : undefined}
        aria-modal={mobileOpen || undefined}
        aria-label="Dashboard navigation"
        className={`
          fixed top-0 left-0 h-screen z-50
          bg-[#102541] text-white
          flex flex-col transition-all duration-300
          ${collapsed ? "lg:w-20" : "lg:w-64"}
          w-64
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Company Logo */}

        <div className="flex items-center gap-3 px-4 h-20 border-b border-white/10 shrink-0">
          <img
            src="/vividnex-logo.jpeg"
            alt="VividNex"
            className="w-12 h-12 rounded-xl object-contain"
          />

          <div className={collapsed ? "lg:hidden" : ""}>
            <h1 className="text-xl font-bold tracking-wide">VividNex</h1>

            <p className="text-[10px] text-blue-300 tracking-[3px]">HRMS</p>
          </div>

          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={22} />
          </button>
        </div>

        {/* Collapse Button */}

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex absolute -right-3 top-24 bg-blue-600 text-white w-7 h-7 rounded-full items-center justify-center shadow-lg hover:bg-blue-500"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
        </button>

        {/* Navigation */}

        <div className="flex-1 overflow-y-auto px-3 py-5">
          <nav aria-label="Modules">
            {groups.map((group) => (
              <section key={group.title} className="mb-4">
                <button
                  aria-expanded={!hidden[group.title]}
                  onClick={() => setHidden({ ...hidden, [group.title]: !hidden[group.title] })}
                  className={
                    "flex w-full items-center justify-between px-3 py-2 text-[11px] font-semibold uppercase tracking-widest text-blue-200/80 " +
                    (collapsed ? "lg:hidden" : "")
                  }
                >
                  {group.title}
                  <ChevronDown className={hidden[group.title] ? "-rotate-90" : ""} size={14} />
                </button>
                <div className={hidden[group.title] ? (collapsed ? "hidden lg:block" : "hidden") : ""}>
                  {group.items.map((item) => {
                    const Icon = item.icon

                    return (
                      <button
                        key={item.name}
                        title={item.name}
                        aria-label={item.name}
                        aria-current={activeMenu === item.name ? "page" : undefined}
                        onClick={() => {
                          setActiveMenu(item.name)
                          setMobileOpen(false)
                        }}
                        className={`
                    w-full flex items-center gap-3
                    px-3 py-2.5 rounded-xl
                    text-sm font-medium transition-all
                    ${collapsed ? "lg:justify-center" : ""}
                    ${
                      activeMenu === item.name
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }
                  `}
                      >
                        <Icon size={20} className="shrink-0" />

                        <span className={collapsed ? "lg:hidden" : ""}>{item.name}</span>
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
          </nav>
        </div>

        {/* Logout */}

        <div className="p-3 border-t border-white/10">
          <button
            onClick={handleLogout}
            title="Logout"
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-300 hover:bg-red-500/15 ${
              collapsed ? "lg:justify-center" : ""
            }`}
          >
            <LogOut size={20} />

            <span className={collapsed ? "lg:hidden" : ""}>Logout</span>
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
