import {exportReport} from "../../utils/reportExport"
import { useEffect, useState } from "react"
import { FileText, Eye, Download } from "lucide-react"
import toast from "react-hot-toast"

import api from "../../services/api"
import SalarySlip from "./SalarySlip"
import downloadPayslip from "../../utils/downloadPayslip"

import {
  formatMoney,
  formatMonth
} from "../../utils/payrollUtils"

function MyPayslips({ darkMode }) {
  const [payrolls, setPayrolls] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true

    async function loadPayslips() {
      try {
        setLoading(true)
        setError(false)

        const response = await api.get("/payroll/my")

        if (active) {
          setPayrolls(response.data.payrolls || [])
        }
      } catch {
        if (active) setError(true)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadPayslips()

    return () => {
      active = false
    }
  }, [retry])

  async function handleDownload(item) {
    try {
      await downloadPayslip(item)
      toast.success("Payslip downloaded")
    } catch {
      toast.error("Download failed")
    }
  }

  if (loading) {
    return <p className="text-center py-12">Loading payslips...</p>
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p>Unable to load payslips</p>

        <button
          onClick={() => setRetry((value) => value + 1)}
          className="text-blue-500 mt-3"
        >
          Try Again
        </button>
      </div>
    )
  }

  return (
    <>
      <div className="workspace row">{[...new Set(payrolls.map(p=>p.month.slice(0,4)))].map(year=>
        <button key={year} onClick={()=>exportReport("PDF","Salary statement "+year,[["Month","Gross INR","Deductions INR","Net INR","Status"],...payrolls.filter(p=>p.month.startsWith(year)).map(p=>[p.month,p.grossSalary,p.totalDeductions,p.netSalary,p.status])])}>Download {year} statement</button>)}</div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {payrolls.map((item) => (
          <div
            key={item._id}
            className={`rounded-3xl p-6 border shadow-sm
            ${
              darkMode
                ? "bg-[#152238] border-slate-700 text-white"
                : "bg-white border-slate-100 text-slate-800"
            }`}
          >
            <div className="flex justify-between items-center">
              <div className="bg-blue-100 text-blue-600 rounded-2xl p-3">
                <FileText size={25} />
              </div>

              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full
                ${
                  item.status === "Paid"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-orange-100 text-orange-700"
                }`}
              >
                {item.status}
              </span>
            </div>

            <h3 className="text-lg font-bold mt-5">
              {formatMonth(item.month)}
            </h3>

            <p className="opacity-60 text-sm mt-3">Net Salary</p>

            <h2 className="text-3xl font-bold mt-1">
              {formatMoney(item.netSalary)}
              {item.reimbursementPaise > 0 && <small className="block">Claims +{formatMoney(item.reimbursementPaise / 100)} · Combined {formatMoney(item.netSalary + item.reimbursementPaise / 100)}</small>}
            </h2>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setSelected(item)}
                className="flex-1 flex gap-2 justify-center items-center
                border border-blue-500 text-blue-500 py-3 rounded-xl"
              >
                <Eye size={17} />
                View
              </button>

              <button
                onClick={() => handleDownload(item)}
                className="flex-1 flex gap-2 justify-center items-center
                bg-blue-600 text-white py-3 rounded-xl"
              >
                <Download size={17} />
                PDF
              </button>
            </div>
          </div>
        ))}
      </div>

      {!payrolls.length && (
        <div className="text-center py-16">
          <FileText size={48} className="mx-auto text-slate-400 mb-3" />

          <h3 className="font-semibold">
            No payslips available yet
          </h3>
        </div>
      )}

      {selected && (
        <SalarySlip
          payroll={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  )
}

export default MyPayslips