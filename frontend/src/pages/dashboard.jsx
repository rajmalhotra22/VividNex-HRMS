import ModuleBoundary from "../components/dashboard/ModuleBoundary"
import { lazy, Suspense, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"

import {
  Bot,
  Users,
  UserCheck,
  UserX,
  Clock3,
  CircleHelp,
  ShieldCheck
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../services/api"
import DashboardLayout from "../layouts/DashboardLayout"

import WelcomeBanner from "../components/dashboard/WelcomeBanner"
import StatsCards from "../components/dashboard/StatsCards"

const AttendanceChart = lazy(() => import("../components/dashboard/AttendanceChart"))
const DepartmentChart = lazy(() => import("../components/dashboard/DepartmentChart"))
const PayrollChart = lazy(() => import("../components/dashboard/PayrollChart"))
const LeaveAnalytics = lazy(() => import("../components/dashboard/LeaveAnalytics"))

const Employees = lazy(() => import("./Employees"))
const Departments = lazy(() => import("./Departments"))
const Attendance = lazy(() => import("./Attendance"))
const LeaveManagement = lazy(() => import("./LeaveManagement"))
const MyProfile = lazy(() => import("./MyProfile"))
const Settings = lazy(() => import("./Settings"))
const UserManagement = lazy(() => import("./UserManagement"))
const EmployeeDashboard = lazy(() => import("./EmployeeDashboard"))
const Payroll = lazy(() => import("./Payroll"))
const Tasks = lazy(() => import("./Tasks"))
const Recruitment = lazy(() => import("./Recruitment"))
const Performance = lazy(() => import("./Performance"))
const Learning = lazy(() => import("./Learning"))
const Onboarding = lazy(() => import("./Onboarding"))
const Offboarding = lazy(() => import("./Offboarding"))
const Notifications = lazy(() => import("./Notifications"))
const Reports = lazy(() => import("./Reports"))
const Helpdesk = lazy(() => import("./Helpdesk"))
const Expenses = lazy(() => import("./Expenses"))
const Rosters = lazy(() => import("./Rosters"))
const Engagement = lazy(() => import("./Engagement"))
const Assets = lazy(() => import("./Assets"))
const Organization = lazy(() => import("./Organization"))
const Calendar = lazy(() => import("./Calendar"))
const Assistant = lazy(() => import("./Assistant"))
const Workflows = lazy(() => import("./Workflows"))
const Trends = lazy(() => import("./Trends"))
const Privacy = lazy(() => import("./Privacy"))
const Documents = lazy(() => import("./Documents"))

function ModuleLoading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
      Loading module...
    </div>
  )
}

function DashboardChartsLoading({ darkMode }) {
  const panelClass = `h-64 animate-pulse rounded-2xl ${
    darkMode ? "bg-[#152238]" : "bg-slate-100"
  }`

  return (
    <div role="status" aria-label="Loading dashboard charts" className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className={panelClass} />
        <div className={panelClass} />
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className={panelClass} />
        <div className={panelClass} />
      </div>
    </div>
  )
}

function Dashboard() {
  const navigate = useNavigate()

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)

  const [activeMenu, setActiveMenu] = useState("Dashboard")

  const [stats, setStats] = useState(null)
  const [attendanceStats, setAttendanceStats] = useState(null)
  const [leaveStats, setLeaveStats] = useState(null)
  const [payrollStats, setPayrollStats] = useState(null)

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("vividnex-theme") === "dark"
  )

  const canManage = ["Admin", "HR"].includes(user?.role)

  const canViewDirectory = [
    "Admin",
    "HR",
    "Manager"
  ].includes(user?.role)

  useEffect(() => {
    localStorage.setItem(
      "vividnex-theme",
      darkMode ? "dark" : "light"
    )
  }, [darkMode])

  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      (response) => response,

      (err) => {
        if (err.response?.status === 401) {
          navigate("/", { replace: true })
        }

        return Promise.reject(err)
      }
    )

    return () => {
      api.interceptors.response.eject(interceptor)
    }
  }, [navigate])

  useEffect(() => {
    let active = true

    async function loadProfile() {
      try {
        setLoading(true)
        setError(false)

        const response = await api.get("/profile")

        if (!response.data.user) {
          throw new Error("Profile unavailable")
        }

        if (active) setUser(response.data.user)
      } catch {
        if (active) setError(true)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [retry])

  useEffect(() => {
    if (!canManage || activeMenu !== "Dashboard") return

    let active = true
    let fetching = false

    async function loadAnalytics() {
      if (fetching) return

      fetching = true

      const [
        employees,
        departments,
        attendance,
        leaves,
        payroll
      ] = await Promise.allSettled([
        api.get("/employees/stats"),
        api.get("/departments"),
        api.get("/attendance/team"),
        api.get("/leaves/analytics"),
        api.get("/payroll/analytics")
      ])

      fetching = false

      if (!active) return

      if (employees.status === "fulfilled") {
        const employeeData = employees.value.data

        setStats({
          ...employeeData,

          totalDepartments:
            departments.status === "fulfilled"
              ? departments.value.data.total ??
                employeeData.totalDepartments
              : employeeData.totalDepartments
        })
      } else {
        setStats(null)
      }

      setAttendanceStats(
        attendance.status === "fulfilled"
          ? attendance.value.data.summary
          : null
      )

      setLeaveStats(
        leaves.status === "fulfilled"
          ? leaves.value.data
          : null
      )

      setPayrollStats(
        payroll.status === "fulfilled"
          ? payroll.value.data
          : null
      )
    }

    loadAnalytics()

    const interval = setInterval(loadAnalytics, 60000)

    return () => {
      active = false
      clearInterval(interval)
    }
  }, [activeMenu, canManage])

  async function handleLogout() {
    try {
      await api.post("/auth/logout")

      toast.success("Logged out successfully")

      navigate("/", { replace: true })
    } catch {
      toast.error("Unable to logout")
    }
  }

  function renderDashboard() {
    const attendanceCards = [
      {
        title: "Present",
        value: attendanceStats?.present ?? "—",
        icon: UserCheck,
        color: "text-emerald-500"
      },
      {
        title: "Absent",
        value: attendanceStats?.absent ?? "—",
        icon: UserX,
        color: "text-rose-500"
      },
      {
        title: "Late Arrival",
        value: attendanceStats?.late ?? "—",
        icon: Clock3,
        color: "text-orange-500"
      },
      {
        title: "Not Marked",
        value: attendanceStats?.notMarked ?? "—",
        icon: CircleHelp,
        color: "text-blue-500"
      }
    ]

    return (
      <div className="space-y-6">
        <WelcomeBanner
          user={user}
          setActiveMenu={setActiveMenu}
        />

        {!canManage ? (
          <EmployeeDashboard
            user={user}
            darkMode={darkMode}
            setActiveMenu={setActiveMenu}
          />
        ) : (
          <>
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <h2 className="font-bold text-xl">
                Workforce Overview
              </h2>

              <div className="flex flex-wrap gap-3">
                {user.role === "Admin" && (
                  <button
                    onClick={() => setActiveMenu("User Management")}
                    className="flex gap-2 items-center bg-violet-100
                    text-violet-700 rounded-xl px-4 py-2.5 text-sm font-semibold"
                  >
                    <ShieldCheck size={17} />
                    Manage Users
                  </button>
                )}

                <button
                  onClick={() => setActiveMenu("Employees")}
                  className="flex gap-2 items-center bg-blue-600
                  text-white rounded-xl px-4 py-2.5 text-sm font-semibold"
                >
                  <Users size={17} />
                  View Employees
                </button>
              </div>
            </div>

            <StatsCards
              stats={stats}
              darkMode={darkMode}
              leaveStats={leaveStats}
              payrollStats={payrollStats}
            />

            <div className="flex justify-between items-center">
              <h2 className="font-bold text-lg">
                Today's Attendance
              </h2>

              <button
                onClick={() => setActiveMenu("Attendance")}
                className="text-blue-500 text-sm font-medium"
              >
                View Attendance →
              </button>
            </div>

            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              {attendanceCards.map((card) => {
                const Icon = card.icon

                return (
                  <div
                    key={card.title}
                    className={`p-5 rounded-2xl border shadow-sm
                    ${
                      darkMode
                        ? "bg-[#152238] border-slate-700"
                        : "bg-white border-slate-100"
                    }`}
                  >
                    <Icon className={card.color} size={24} />

                    <p className="text-sm mt-3 opacity-70">
                      {card.title}
                    </p>

                    <h3 className="text-2xl font-bold mt-1">
                      {card.value}
                    </h3>
                  </div>
                )
              })}
            </div>

            <Suspense fallback={<DashboardChartsLoading darkMode={darkMode} />}>
              <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-6">
                <AttendanceChart darkMode={darkMode} />

                <DepartmentChart
                  darkMode={darkMode}
                  stats={stats}
                />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-6">
                <PayrollChart
                  darkMode={darkMode}
                  payrollStats={payrollStats}
                />

                <LeaveAnalytics
                  darkMode={darkMode}
                  leaveStats={leaveStats}
                  setActiveMenu={setActiveMenu}
                />
              </div>
            </Suspense>
          </>
        )}
      </div>
    )
  }

  function renderPage() {
    switch (activeMenu) {
      case "Dashboard":
        return renderDashboard()

      case "Employees":
        return canViewDirectory ? (
          <Employees user={user} darkMode={darkMode} />
        ) : (
          <p>Access denied</p>
        )

      case "Departments":
        return canViewDirectory ? (
          <Departments user={user} darkMode={darkMode} />
        ) : (
          <p>Access denied</p>
        )

      case "Attendance":
        return <Attendance user={user} darkMode={darkMode} />

      case "Leave Management":
        return (
          <LeaveManagement user={user} darkMode={darkMode} />
        )

      case "Payroll":
        return <Payroll user={user} darkMode={darkMode} />
        case "Tasks":
  return (
    <Tasks
      user={user}
      darkMode={darkMode}
    />
  )

      case "Recruitment":
        return <Recruitment user={user} darkMode={darkMode} />

      case "Performance":
        return <Performance user={user} darkMode={darkMode} />

      case "Learning":
        return <Learning user={user} darkMode={darkMode} />

      case "Onboarding":
        return <Onboarding user={user} darkMode={darkMode} setActiveMenu={setActiveMenu} />

      case "Offboarding":
      case "My Exit":
        return <Offboarding user={user} darkMode={darkMode} />

      case "Notifications":
        return <Notifications user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Reports":
        return <Reports user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Helpdesk":
        return <Helpdesk user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Expenses":
        return <Expenses user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Rosters":
        return <Rosters user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Engagement":
        return <Engagement user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Assets":
        return <Assets user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Organization":
        return <Organization user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Calendar":
        return <Calendar user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "AI Assistant":
        return <Assistant user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Workflows":
        return <Workflows user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Trends":
        return <Trends user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Privacy":
        return <Privacy user={user} darkMode={darkMode} navigate={setActiveMenu} />

      case "Documents":
        return <Documents user={user} darkMode={darkMode} />

      case "My Profile":
        return (
          <MyProfile
            user={user}
            setUser={setUser}
            darkMode={darkMode}
          />
        )

      case "User Management":
        return user.role === "Admin" ? (
          <UserManagement user={user} darkMode={darkMode} />
        ) : (
          <p>Access denied</p>
        )

      case "Settings":
        return (
          <div className="space-y-5">
            {user.role === "Admin" && (
              <button
                onClick={() => setActiveMenu("User Management")}
                className="bg-blue-600 text-white px-5 py-3 rounded-xl"
              >
                Manage User Roles & Access
              </button>
            )}

            <Settings
              admin={user.role==="Admin"}
              darkMode={darkMode}
              setDarkMode={setDarkMode}
            />
          </div>
        )

      default:
        return (
          <div className="text-center py-20">
            <h2 className="text-2xl font-bold">
              {activeMenu}
            </h2>

            <p className="mt-3 opacity-60">
              This page is unavailable. Return to the dashboard to choose an accessible page.
            </p>

            <button
              onClick={() => setActiveMenu("Dashboard")}
              className="mt-5 bg-blue-600 text-white px-5 py-3 rounded-xl"
            >
              Back to Dashboard
            </button>
          </div>
        )
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />

          <p className="mt-4 text-slate-500">
            Loading VividNex HRMS...
          </p>
        </div>
      </div>
    )
  }

  if (error || !user) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center gap-4">
        <h2 className="font-bold text-xl">
          Unable to load dashboard
        </h2>

        <button
          onClick={() => setRetry((value) => value + 1)}
          className="bg-blue-600 text-white px-5 py-3 rounded-xl"
        >
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div className={darkMode ? "dark" : ""}>
    <DashboardLayout
      user={user}
      handleLogout={handleLogout}
      darkMode={darkMode}
      setDarkMode={setDarkMode}
      activeMenu={activeMenu}
      setActiveMenu={setActiveMenu}
    >
      <div className={darkMode ? "text-white" : "text-slate-800"}>
        <ModuleBoundary key={activeMenu}><Suspense fallback={<ModuleLoading />}>
          {renderPage()}
        </Suspense></ModuleBoundary>

        <footer className="text-center text-xs opacity-60 py-8">
          © {new Date().getFullYear()} VividNex HRMS.
          All Rights Reserved.
        </footer>

        <button
          onClick={() => setActiveMenu("AI Assistant")}
          aria-label="Open AI Assistant"
          className="fixed bottom-24 right-4 md:bottom-6 md:right-6 z-40 w-14 h-14 rounded-full
          bg-gradient-to-r from-violet-600 to-blue-600
          text-white shadow-xl hidden md:flex items-center justify-center
          hover:scale-110 transition"
        >
          <Bot size={26} />
        </button>
      </div>
    </DashboardLayout>
    </div>
  )
}

export default Dashboard