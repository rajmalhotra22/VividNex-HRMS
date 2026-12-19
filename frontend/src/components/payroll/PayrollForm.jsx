import {useData,save} from "../../services/workspace"
import { useState } from "react"
import { X, Calculator, Save } from "lucide-react"
import toast from "react-hot-toast"
import api from "../../services/api"

import {
  earnings,
  deductions,
  calculateSalary,
  formatMoney,
  currentMonth
} from "../../utils/payrollUtils"

function PayrollForm({
  employees,
  selectedPayroll,
  month,
  onClose,
  onSuccess,
  darkMode
}) {
  const {data,reload}=useData("/policies")
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState(() => ({
    employeeId: selectedPayroll?.employeeId || "",
    month: selectedPayroll?.month || month,
    remarks: selectedPayroll?.remarks || "",

    ...Object.fromEntries(
      [...earnings, ...deductions].map(([key]) => [
        key,
        selectedPayroll?.[key] ?? ""
      ])
    )
  }))

  const employee = employees.find(
    (item) => item.employeeId === form.employeeId
  )

  const salary = calculateSalary(form)

  const inputStyle = `w-full rounded-xl border px-4 py-3
    outline-none focus:ring-2 focus:ring-blue-500
    ${
      darkMode
        ? "bg-slate-800 border-slate-600 text-white"
        : "bg-white border-slate-200 text-slate-800"
    }`

  function handleChange(e) {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (loading) return

    if (!form.employeeId || !form.month) {
      return toast.error("Select employee and salary month")
    }

    if (Number(form.basicSalary) <= 0) {
      return toast.error("Enter a valid basic salary")
    }

    const invalidAmount = [...earnings, ...deductions].some(
      ([key]) =>
        form[key] !== "" &&
        !/^\d{1,9}(\.\d{1,2})?$/.test(String(form[key]))
    )

    if (invalidAmount) {
      return toast.error("Enter valid amounts with up to 2 decimals")
    }

    if (salary.netSalary < 0) {
      return toast.error("Deductions cannot exceed gross salary")
    }

    try {
      setLoading(true)

      let response

      if (selectedPayroll) {
        response = await api.put(
          `/payroll/${selectedPayroll._id}`,
          { ...form, version: selectedPayroll.updatedAt }
        )
      } else {
        response = await api.post("/payroll/generate", form)
      }

      toast.success(response.data.message || "Salary saved")

      onSuccess(form.month)
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to save salary"
      )
    } finally {
      setLoading(false)
    }
  }

  function renderFields(fields) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map(([key, label]) => (
          <div key={key}>
            <label
              htmlFor={key}
              className="block text-sm font-medium mb-2"
            >
              {label}
            </label>

            <input
              id={key}
              type="number"
              name={key}
              value={form[key]}
              onChange={handleChange}
              placeholder="₹ 0"
              min="0"
              max="999999999.99"
              step="0.01"
              required={key === "basicSalary"}
              className={inputStyle}
            />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Salary form"
        className={`w-full max-w-4xl rounded-3xl
        max-h-[92vh] overflow-y-auto shadow-2xl
        ${darkMode ? "bg-[#152238] text-white" : "bg-white text-slate-800"}`}
      >
        <div className="bg-gradient-to-r from-[#002B5B] to-blue-600 text-white p-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">
              {selectedPayroll ? "Edit Salary" : "Generate Salary"}
            </h2>

            <p className="text-sm text-blue-100 mt-1">
              Employee payroll management
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
            className="p-2 rounded-xl bg-white/15"
          >
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-7">
          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm mb-2 font-medium">
                Select Employee
              </label>

              <select
                name="employeeId"
                value={form.employeeId}
                onChange={handleChange}
                disabled={!!selectedPayroll}
                className={inputStyle}
                required
              >
                <option value="">Choose employee</option>

                {selectedPayroll && !employee && (
                  <option value={selectedPayroll.employeeId}>
                    {selectedPayroll.employeeName}
                  </option>
                )}

                {employees.map((item) => (
                  <option key={item._id} value={item.employeeId}>
                    {item.employeeId} - {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm mb-2 font-medium">
                Salary Month
              </label>

              <input
                type="month"
                name="month"
                value={form.month}
                max={currentMonth()}
                onChange={handleChange}
                disabled={!!selectedPayroll}
                required
                className={inputStyle}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {data?.templates.map(t=><button key={t._id} type="button" onClick={()=>setForm({...form,...t.amounts})}>Use {t.name}</button>)}
            <button type="button" onClick={()=>{const name=prompt("Save current amounts under template name");if(name)save("/policies/templates",{...form,name},reload)}}>Save template</button>
            <p>Enter reviewed amounts for the applicable jurisdiction. No statutory rates are applied automatically.</p>
          </div>
          {employee && (
            <div
              className={`rounded-2xl p-4 grid sm:grid-cols-3 gap-4
              ${darkMode ? "bg-slate-800" : "bg-blue-50"}`}
            >
              <div>
                <p className="text-xs opacity-60">Department</p>
                <p className="font-semibold">{employee.department}</p>
              </div>

              <div>
                <p className="text-xs opacity-60">Designation</p>
                <p className="font-semibold">
                  {employee.designation || "-"}
                </p>
              </div>

              <div>
                <p className="text-xs opacity-60">Monthly Salary Reference</p>
                <p className="font-semibold">
                  {formatMoney(employee.salary)}
                </p>
              </div>
            </div>
          )}

          <section>
            <h3 className="font-bold text-lg text-emerald-600 mb-4">
              Earnings & Allowances
            </h3>

            {renderFields(earnings)}
          </section>

          <section>
            <h3 className="font-bold text-lg text-rose-500 mb-4">
              Deductions
            </h3>

            {renderFields(deductions)}
          </section>

          <div>
            <label className="text-sm font-medium block mb-2">
              Remarks
            </label>

            <textarea
              name="remarks"
              value={form.remarks}
              onChange={handleChange}
              placeholder="Enter additional remarks"
              rows={3}
              className={inputStyle}
            />
          </div>

          <div className="rounded-3xl bg-gradient-to-r from-[#002B5B] to-blue-700 p-6 text-white">
            <h3 className="flex gap-2 items-center font-semibold mb-5">
              <Calculator size={20} />
              Live Salary Preview
            </h3>

            <div className="grid sm:grid-cols-3 gap-5">
              <div>
                <p className="text-blue-200 text-sm">Gross Salary</p>

                <h2 className="font-bold text-xl mt-1">
                  {formatMoney(salary.grossSalary)}
                </h2>
              </div>

              <div>
                <p className="text-blue-200 text-sm">Total Deductions</p>

                <h2 className="font-bold text-xl mt-1 text-rose-200">
                  {formatMoney(salary.totalDeductions)}
                </h2>
              </div>

              <div>
                <p className="text-blue-200 text-sm">Net Salary</p>

                <h2 className="font-bold text-2xl mt-1 text-emerald-300">
                  {formatMoney(salary.netSalary)}
                </h2>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="border border-slate-300 rounded-xl px-5 py-3"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 bg-blue-600
              hover:bg-blue-700 text-white px-5 py-3 rounded-xl
              disabled:opacity-50"
            >
              <Save size={18} />

              {loading
                ? "Saving..."
                : selectedPayroll
                  ? "Update Salary"
                  : "Generate Salary"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default PayrollForm