import { useState } from "react"
import { X, Download } from "lucide-react"
import toast from "react-hot-toast"

import downloadPayslip from "../../utils/downloadPayslip"

import {
  earnings,
  deductions,
  formatMoney,
  formatMonth
} from "../../utils/payrollUtils"

function SalarySlip({ payroll, onClose }) {
  const [downloading, setDownloading] = useState(false)

  async function handleDownload() {
    try {
      setDownloading(true)

      await downloadPayslip(payroll)

      toast.success("Payslip downloaded")
    } catch {
      toast.error("Unable to download payslip")
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Salary slip"
        className="bg-white text-slate-800 w-full max-w-3xl
        rounded-3xl shadow-2xl max-h-[92vh] overflow-y-auto"
      >
        <div className="bg-[#002B5B] text-white p-6 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img
              src="/vividnex-logo.jpeg"
              alt="VividNex"
              className="w-14 h-14 rounded-xl object-contain"
            />

            <div>
              <h2 className="text-xl font-bold">VividNex</h2>

              <p className="text-sm text-blue-200">
                Inspiring Digital Excellence
              </p>
            </div>
          </div>

          <button onClick={onClose} aria-label="Close payslip">
            <X size={24} />
          </button>
        </div>

        <div className="p-6">
          <div className="text-center mb-7">
            <h2 className="text-xl font-bold">SALARY SLIP</h2>

            <p className="text-slate-500">
              {formatMonth(payroll.month)}
            </p>

            <span
              className={`inline-block px-4 py-1 mt-3 rounded-full
              text-xs font-semibold
              ${
                payroll.status === "Paid"
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-orange-100 text-orange-700"
              }`}
            >
              {payroll.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-5 bg-slate-50 p-5 rounded-2xl mb-6">
            {[
              ["Employee Name", payroll.employeeName],
              ["Employee ID", payroll.employeeId],
              ["Department", payroll.department],
              ["Designation", payroll.designation]
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-xs text-slate-500">{label}</p>

                <p className="font-semibold mt-1">
                  {value || "-"}
                </p>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <h3 className="bg-emerald-50 text-emerald-700 font-bold p-4">
                Earnings
              </h3>

              {earnings.map(([key, label]) => (
                <div
                  key={key}
                  className="flex justify-between gap-3 p-3 text-sm border-b border-slate-100"
                >
                  <span>{label}</span>
                  <span>{formatMoney(payroll[key])}</span>
                </div>
              ))}

              <div className="flex justify-between font-bold p-4">
                <span>Gross Salary</span>
                <span>{formatMoney(payroll.grossSalary)}</span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <h3 className="bg-rose-50 text-rose-600 font-bold p-4">
                Deductions
              </h3>

              {deductions.map(([key, label]) => (
                <div
                  key={key}
                  className="flex justify-between gap-3 p-3 text-sm border-b border-slate-100"
                >
                  <span>{label}</span>
                  <span>{formatMoney(payroll[key])}</span>
                </div>
              ))}

              <div className="flex justify-between font-bold p-4">
                <span>Total Deductions</span>
                <span>{formatMoney(payroll.totalDeductions)}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 bg-blue-50 rounded-2xl p-5 flex flex-wrap gap-3 justify-between items-center">
            <h3 className="font-bold text-blue-900">
              Net Salary
            </h3>

            <h2 className="text-2xl font-bold text-blue-700">
              {formatMoney(payroll.netSalary)}
              {payroll.reimbursementPaise > 0 && <small className="block">Claims +{formatMoney(payroll.reimbursementPaise / 100)} · Combined {formatMoney(payroll.netSalary + payroll.reimbursementPaise / 100)}</small>}
            </h2>
          </div>

          {payroll.status === "Paid" && (
            <div className="mt-5 space-y-2 text-sm text-slate-600">
              <p>Payment Mode — {payroll.paymentMode}</p>

              <p>
                Transaction Reference — {payroll.transactionReference || "-"}
              </p>

              <p>
                Payment Date —{" "}
                {payroll.paymentDate
                  ? new Date(payroll.paymentDate).toLocaleDateString(
                      "en-IN",
                      { timeZone: "Asia/Kolkata" }
                    )
                  : "-"}
              </p>
            </div>
          )}

          <button
            onClick={handleDownload}
            disabled={downloading}
            className="w-full mt-6 bg-blue-600 hover:bg-blue-700
            text-white py-3.5 rounded-xl font-semibold
            flex justify-center items-center gap-2 disabled:opacity-50"
          >
            <Download size={19} />

            {downloading ? "Downloading..." : "Download Payslip PDF"}
          </button>
        </div>
      </div>
    </div>
  )
}

export default SalarySlip