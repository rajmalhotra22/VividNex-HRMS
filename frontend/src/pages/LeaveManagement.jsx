import LeavePolicy from "../components/leave/LeavePolicy"
import {
  useState,
  useEffect
} from "react"

import {
  Plus,
  CalendarDays,
  ClipboardCheck,
  History,
  RefreshCw
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../services/api"

import LeaveBalance from "../components/leave/LeaveBalance"

import ApplyLeaveForm from "../components/leave/ApplyLeaveForm"

import LeaveHistory from "../components/leave/LeaveHistory"

import LeaveApprovals from "../components/leave/LeaveApprovals"

import LeaveCalendar from "../components/leave/LeaveCalendar"

function LeaveManagement({ user, darkMode }) {

  const currentYear = Number(
    new Intl.DateTimeFormat("en", {
      year: "numeric",
      timeZone: "Asia/Kolkata"
    }).format(new Date())
  )

  const [year, setYear] = useState(currentYear)

  const [activeTab, setActiveTab] =
    useState("My Leaves")

  const [balances, setBalances] = useState([])

  const [leaves, setLeaves] = useState([])

  const [requests, setRequests] = useState([])

  const [today, setToday] = useState("")

  const [showForm, setShowForm] = useState(false)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState(false)

  const [refresh, setRefresh] = useState(0)

  const canApprove = [
    "Admin",
    "HR",
    "Manager"
  ].includes(user.role)

  useEffect(() => {

    let cancelled = false

    async function fetchLeaves() {

      try {

        const result = await Promise.all([
          api.get("/leaves/balance", {
            params: { year }
          }),

          api.get("/leaves/my", {
            params: { year }
          }),

          canApprove
            ? api.get("/leaves/requests")
            : Promise.resolve(null)
        ])

        if (cancelled) return

        setBalances(result[0].data.balances)

        setToday(result[0].data.today)

        setLeaves(result[1].data.leaves)

        setRequests(result[2]?.data?.leaves || [])

        setError(false)

      } catch (error) {

        if (!cancelled) {

          setError(true)

          toast.error(
            error.response?.data?.message ||
            "Unable to load leave details"
          )

        }

      } finally {

        if (!cancelled) {
          setLoading(false)
        }

      }
    }

    fetchLeaves()

    const timer = setInterval(
      fetchLeaves,
      60000
    )

    return () => {

      cancelled = true

      clearInterval(timer)

    }

  }, [year, refresh, canApprove])

  function refreshData() {

    setRefresh((prev) => prev + 1)

  }

  function handleSuccess() {

    setShowForm(false)

    setActiveTab("My Leaves")

    refreshData()

  }

  const tabs = [
    {
      name: "My Leaves",
      icon: History
    },
    {
      name: "Leave Calendar",
      icon: CalendarDays
    },
    ...(canApprove
      ? [
          {
            name: "Approvals",
            icon: ClipboardCheck
          }
        ]
      : [])
  ]

  if (loading) {

    return (

      <div className="min-h-96 flex justify-center items-center">

        <div className="w-12 h-12 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />

      </div>

    )
  }

  if (error) {

    return (

      <div className="text-center py-20">

        <h2 className="text-xl font-bold">

          Unable to load leave management

        </h2>

        <button
          onClick={refreshData}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl mt-5"
        >

          Try Again

        </button>

      </div>

    )
  }

  return (

    <div className="space-y-6">

      {["Admin","HR"].includes(user.role)&&<LeavePolicy/>}
      {/* Header */}

      <div className="flex flex-wrap justify-between items-center gap-5">

        <div>

          <h1 className="text-2xl font-bold">
            Leave Management
          </h1>

          <p className="text-sm text-slate-400 mt-2">

            Manage your time off and leave requests.

          </p>

        </div>

        <div className="flex flex-wrap gap-3">

          <select
            value={year}
            onChange={(e) => {

              setLoading(true)

              setYear(Number(e.target.value))

            }}
            className={`
              px-4 py-3 border rounded-xl text-sm
              ${darkMode
                ? "bg-slate-800 border-slate-700"
                : "bg-white border-slate-200"
              }
            `}
          >

            {[currentYear - 1, currentYear, currentYear + 1]
              .map((item) => (

                <option key={item} value={item}>

                  {item}

                </option>

              ))}

          </select>

          <button
            onClick={refreshData}
            aria-label="Refresh leaves"
            className="bg-blue-100 text-blue-600 p-3 rounded-xl"
          >

            <RefreshCw size={20} />

          </button>

          <button
            disabled={year < currentYear}
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-5 py-3 font-semibold disabled:opacity-50"
          >

            <Plus size={20} />

            Apply Leave

          </button>

        </div>

      </div>

      {/* Balance Cards */}

      <LeaveBalance
        balances={balances}
        darkMode={darkMode}
      />

      {/* Tabs */}

      <div className={`
        flex flex-wrap p-2 gap-2 rounded-2xl w-fit
        ${darkMode ? "bg-slate-800" : "bg-white"}
      `}>

        {tabs.map((tab) => {

          const Icon = tab.icon

          return (

            <button
              key={tab.name}
              onClick={() => setActiveTab(tab.name)}
              className={`
                flex items-center gap-2 rounded-xl
                px-5 py-3 text-sm font-semibold
                ${activeTab === tab.name
                  ? "bg-blue-600 text-white shadow-md"
                  : "text-slate-400"
                }
              `}
            >

              <Icon size={18} />

              {tab.name}

              {tab.name === "Approvals" &&
                requests.length > 0 && (

                <span className="bg-red-500 text-white rounded-full px-2 py-0.5 text-xs">

                  {requests.length}

                </span>

              )}

            </button>

          )
        })}

      </div>

      {/* History */}

      {activeTab === "My Leaves" && (

        <LeaveHistory
          leaves={leaves}
          darkMode={darkMode}
          today={today}
          onRefresh={refreshData}
        />

      )}

      {/* Calendar */}

      {activeTab === "Leave Calendar" && (

        <LeaveCalendar
          key={year}
          leaves={leaves}
          darkMode={darkMode}
          today={today}
          year={year}
        />

      )}

      {/* Approvals */}

      {activeTab === "Approvals" && canApprove && (

        <LeaveApprovals
          requests={requests}
          user={user}
          darkMode={darkMode}
          onRefresh={refreshData}
        />

      )}

      {/* Apply Leave Modal */}

      {showForm && (

        <ApplyLeaveForm
          balances={balances}
          today={today}
          year={year}
          darkMode={darkMode}
          onClose={() => setShowForm(false)}
          onSuccess={handleSuccess}
        />

      )}

    </div>

  )
}

export default LeaveManagement