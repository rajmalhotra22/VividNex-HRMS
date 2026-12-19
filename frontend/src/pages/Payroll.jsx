import DeductionReview from "../components/payroll/DeductionReview"
import BatchPayroll from "../components/payroll/BatchPayroll"
import { useState, useEffect } from "react"

import {
  Plus,
  RefreshCw,
  Wallet,
  FileText,
  Building2
} from "lucide-react"

import api from "../services/api"

import PayrollStats from "../components/payroll/PayrollStats"
import PayrollForm from "../components/payroll/PayrollForm"
import PayrollTable from "../components/payroll/PayrollTable"
import MyPayslips from "../components/payroll/MyPayslips"

import {
  currentMonth,
  formatMonth
} from "../utils/payrollUtils"

function Payroll({ user, darkMode }) {
  const canManage = ["Admin", "HR"].includes(user?.role)

  const [tab, setTab] = useState(
    canManage ? "management" : "personal"
  )

  const [month, setMonth] = useState(currentMonth)
  const [payrolls, setPayrolls] = useState([])
  const [employees, setEmployees] = useState([])
  const [summary, setSummary] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [selectedPayroll, setSelectedPayroll] = useState(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    if (!canManage || tab !== "management") return

    let active = true

    async function loadPayroll() {
      try {
        setLoading(true)
        setError("")

        const [payrollResponse, employeesResponse] =
          await Promise.all([
            api.get("/payroll", {
              params: { month }
            }),

            api.get("/payroll/employees")
          ])

        if (!active) return

        setPayrolls(payrollResponse.data.payrolls || [])
        setSummary(payrollResponse.data.summary)
        setEmployees(employeesResponse.data.employees || [])
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || "Unable to load payroll"
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPayroll()

    return () => {
      active = false
    }
  }, [month, refresh, canManage, tab])

  function refreshData() {
    setRefresh((previous) => previous + 1)
  }

  function closeForm() {
    setShowForm(false)
    setSelectedPayroll(null)
  }

  function editSalary(item) {
    setSelectedPayroll(item)
    setShowForm(true)
  }

  function salarySaved(savedMonth) {
    closeForm()
    setMonth(savedMonth)
    refreshData()
  }

  return (
    <div
      className={`space-y-6 ${
        darkMode ? "text-white" : "text-slate-800"
      }`}
    >
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#002B5B] via-blue-700 to-blue-500 text-white p-7">
        <div className="absolute -right-20 -top-28 w-80 h-80 rounded-full border-[45px] border-white/10 pointer-events-none" />

        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <Wallet size={30} />

              <h1 className="text-2xl font-bold">
                Payroll Management
              </h1>
            </div>

            <p className="text-blue-100 text-sm">
              {canManage
                ? "Manage monthly salaries, deductions and payments."
                : "Access your salary history and payslips."}
            </p>
          </div>

          {canManage && tab === "management" && (
            <button
              disabled={loading || !!error}
              onClick={() => {
                setSelectedPayroll(null)
                setShowForm(true)
              }}
              className="flex items-center gap-2 bg-white
              text-blue-700 font-semibold px-5 py-3 rounded-xl
              hover:bg-blue-50 shadow-md disabled:opacity-50"
            >
              <Plus size={20} />
              Generate Salary
            </button>
          )}
        </div>
      </div>

      {canManage && (
        <div
          className={`flex flex-wrap gap-2 p-2 rounded-2xl w-fit
          ${darkMode ? "bg-slate-800" : "bg-white"}`}
        >
          <button
            onClick={() => setTab("management")}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl
            text-sm font-semibold
            ${tab === "management" ? "bg-blue-600 text-white" : ""}`}
          >
            <Building2 size={18} />
            Company Payroll
          </button>

          <button
            onClick={() => setTab("personal")}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl
            text-sm font-semibold
            ${tab === "personal" ? "bg-blue-600 text-white" : ""}`}
          >
            <FileText size={18} />
            My Payslips
          </button>
        </div>
      )}

      {tab === "personal" || !canManage ? (
        <MyPayslips darkMode={darkMode} />
      ) : (
        <>
          {!loading && !error && <DeductionReview key={"review"+month} month={month}/>}
          {!loading && !error && <BatchPayroll key={month} month={month} employees={employees} payrolls={payrolls} done={refreshData}/>}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">
                Payroll Overview
              </h2>

              <p className="text-sm opacity-60">
                {formatMonth(month)}
              </p>
            </div>

            <div className="flex gap-3">
              <input
                type="month"
                value={month}
                max={currentMonth()}
                onChange={(e) => {
                  if (e.target.value) setMonth(e.target.value)
                }}
                className={`border rounded-xl px-4 py-3
                ${
                  darkMode
                    ? "bg-slate-800 border-slate-600"
                    : "bg-white border-slate-200"
                }`}
              />

              <button
                onClick={refreshData}
                disabled={loading}
                aria-label="Refresh payroll"
                className="p-3 bg-blue-100 text-blue-600 rounded-xl"
              >
                <RefreshCw
                  size={20}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="h-10 w-10 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
            </div>
          ) : error ? (
            <div className="text-center py-14">
              <p className="text-red-500">{error}</p>

              <button
                onClick={refreshData}
                className="mt-4 bg-blue-600 text-white px-5 py-2 rounded-xl"
              >
                Try Again
              </button>
            </div>
          ) : (
            <>
              <PayrollStats
                summary={summary}
                darkMode={darkMode}
              />

              <PayrollTable
                payrolls={payrolls}
                onEdit={editSalary}
                onRefresh={refreshData}
                darkMode={darkMode}
              />
            </>
          )}
        </>
      )}

      {showForm && canManage && (
        <PayrollForm
          employees={employees}
          selectedPayroll={selectedPayroll}
          month={month}
          onClose={closeForm}
          onSuccess={salarySaved}
          darkMode={darkMode}
        />
      )}
    </div>
  )
}

export default Payroll