import { useState } from "react"

import {
  Eye,
  Pencil,
  CircleCheck,
  Search,
  Wallet,
  X
} from "lucide-react"

import toast from "react-hot-toast"
import api from "../../services/api"
import SalarySlip from "./SalarySlip"

import { formatMoney } from "../../utils/payrollUtils"

function PayrollTable({
  payrolls,
  onEdit,
  onRefresh,
  darkMode
}) {
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("All")
  const [selected, setSelected] = useState(null)
  const [payment, setPayment] = useState(null)
  const [paymentMode, setPaymentMode] = useState("Bank Transfer")
  const [reference, setReference] = useState("")
  const [loading, setLoading] = useState(false)

  const filtered = payrolls.filter((item) => {
    const text = `${item.employeeName} ${item.employeeId}
      ${item.department}`.toLowerCase()

    return (
      text.includes(search.trim().toLowerCase()) &&
      (status === "All" || item.status === status)
    )
  })

  const inputStyle = `border rounded-xl px-4 py-3 outline-none
    ${darkMode
      ? "bg-slate-800 border-slate-600 text-white"
      : "bg-white border-slate-200 text-slate-800"}`

  function openPayment(item) {
    setPayment(item)
    setPaymentMode("Bank Transfer")
    setReference("")
  }

  async function markPaid(e) {
    e.preventDefault()

    if (loading) return

    if (paymentMode !== "Cash" && !reference.trim()) {
      return toast.error("Enter transaction reference")
    }

    try {
      setLoading(true)

      await api.put(`/payroll/${payment._id}/pay`, {
        paymentMode,
        transactionReference: reference.trim()
      })

      toast.success("Salary marked as paid")

      setPayment(null)
      onRefresh()
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Payment update failed"
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div
        className={`rounded-3xl border shadow-sm overflow-hidden
        ${
          darkMode
            ? "bg-[#152238] border-slate-700 text-white"
            : "bg-white border-slate-100 text-slate-800"
        }`}
      >
        <div className="p-6 flex flex-wrap gap-4 justify-between items-center">
          <div>
            <h2 className="font-bold text-lg">Salary Records</h2>

            <p className="text-sm opacity-60">
              {filtered.length} records found
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-4 text-slate-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee..."
                className={`${inputStyle} pl-10 w-full`}
              />
            </div>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={inputStyle}
            >
              <option value="All">All Status</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm whitespace-nowrap">
            <thead
              className={darkMode ? "bg-slate-800" : "bg-slate-50"}
            >
              <tr>
                {[
                  "Employee",
                  "Department",
                  "Gross Salary",
                  "Deductions",
                  "Net Salary",
                  "Status",
                  "Actions"
                ].map((heading) => (
                  <th
                    key={heading}
                    className="text-left px-5 py-4 font-semibold"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filtered.map((item) => (
                <tr
                  key={item._id}
                  className={`border-t ${
                    darkMode
                      ? "border-slate-700 hover:bg-slate-800"
                      : "border-slate-100 hover:bg-blue-50/40"
                  }`}
                >
                  <td className="px-5 py-4">
                    <div className="flex gap-3 items-center">
                      <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center">
                        {item.employeeName?.charAt(0)}
                      </div>

                      <div>
                        <p className="font-semibold">
                          {item.employeeName}
                        </p>

                        <p className="text-xs opacity-60">
                          {item.employeeId}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">{item.department}</td>

                  <td className="px-5 py-4">
                    {formatMoney(item.grossSalary)}
                  </td>

                  <td className="px-5 py-4 text-rose-500">
                    {formatMoney(item.totalDeductions)}
                  </td>

                  <td className="px-5 py-4 font-bold text-emerald-600">
                    {formatMoney(item.netSalary)}
              {item.reimbursementPaise > 0 && <small className="block">Claims +{formatMoney(item.reimbursementPaise / 100)} · Combined {formatMoney(item.netSalary + item.reimbursementPaise / 100)}</small>}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold
                      ${
                        item.status === "Paid"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-orange-100 text-orange-700"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelected(item)}
                        title="View Payslip"
                        className="bg-blue-100 text-blue-600 p-2 rounded-xl"
                      >
                        <Eye size={17} />
                      </button>

                      {item.status === "Pending" && (
                        <>
                          {!item.approvedAt && <button
                            onClick={() => onEdit(item)}
                            title="Edit Salary"
                            className="bg-orange-100 text-orange-600 p-2 rounded-xl"
                          >
                            <Pencil size={17} />
                          </button>}
                          {item.reviewRequired && !item.approvedAt ?
                            <button className="text-blue-500" onClick={async()=>{
                              if(!confirm("Approve and lock this payroll calculation?"))return
                              try {
                                await api.post("/policies/"+item._id+"/approve",{version:item.updatedAt})
                                onRefresh()
                              } catch(error){toast.error(error.response?.data?.message||"Unable to approve")}
                            }}>Approve and lock</button> :

                          <button
                            onClick={() => openPayment(item)}
                            title="Mark as Paid"
                            className="bg-emerald-100 text-emerald-600 p-2 rounded-xl"
                          >
                            <CircleCheck size={17} />
                          </button>}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="text-center py-16">
              <Wallet
                size={45}
                className="mx-auto text-slate-400 mb-3"
              />

              <h3 className="font-semibold">No salary records found</h3>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <SalarySlip
          payroll={selected}
          onClose={() => setSelected(null)}
        />
      )}

      {payment && (
        <div className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={markPaid}
            className={`w-full max-w-md rounded-3xl p-6 space-y-5
            ${darkMode ? "bg-[#152238] text-white" : "bg-white text-slate-800"}`}
          >
            <div className="flex justify-between">
              <h2 className="font-bold text-xl">Record Payment</h2>

              <button
                type="button"
                onClick={() => setPayment(null)}
                disabled={loading}
                aria-label="Close"
              >
                <X size={22} />
              </button>
            </div>

            <div className="bg-emerald-50 text-emerald-800 rounded-2xl p-5">
              <p>{payment.employeeName}</p>

              <h2 className="text-2xl font-bold mt-1">
                {formatMoney(payment.netSalary)}
              {payment.reimbursementPaise > 0 && <small className="block">Claims +{formatMoney(payment.reimbursementPaise / 100)} · Combined {formatMoney(payment.netSalary + payment.reimbursementPaise / 100)}</small>}
              </h2>
            </div>

            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              className={`${inputStyle} w-full`}
            >
              <option>Bank Transfer</option>
              <option>UPI</option>
              <option>Cheque</option>
              <option>Cash</option>
            </select>

            <input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Transaction reference"
              maxLength={100}
              required={paymentMode !== "Cash"}
              className={`${inputStyle} w-full`}
            />

            <p className="text-sm opacity-70">
              Confirm an existing payment. This action records the
              payment and locks salary editing. No money is transferred.
            </p>

            <button
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 text-white font-semibold py-3 disabled:opacity-50"
            >
              {loading ? "Updating..." : "Confirm Payment"}
            </button>
          </form>
        </div>
      )}
    </>
  )
}

export default PayrollTable