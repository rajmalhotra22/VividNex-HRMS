export const earnings = [
  ["basicSalary", "Basic Salary"],
  ["hra", "House Rent Allowance"],
  ["medicalAllowance", "Medical Allowance"],
  ["travelAllowance", "Travel Allowance"],
  ["specialAllowance", "Special Allowance"],
  ["arrears","Arrears"],
  ["overtimePay","Overtime pay"],
  ["bonus", "Bonus"],
  ["incentives", "Incentives"]
]

export const deductions = [
  ["professionalTax","Professional tax"],
  ["pf", "Provident Fund (PF)"],
  ["esi", "ESI"],
  ["tds", "TDS"],
  ["lossOfPay", "Loss of Pay"],
  ["otherDeductions", "Other Deductions"]
]

export function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0
  }).format(Number(value || 0))
}

export function currentMonth() {
  return new Date(Date.now() + 19800000)
    .toISOString()
    .slice(0, 7)
}

export function formatMonth(month) {
  if (!month) return "-"

  return new Date(`${month}-01T00:00:00Z`)
    .toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata"
    })
}

export function calculateSalary(form) {
  const sum = (fields) =>
    fields.reduce((total, [key]) => {
      return total + Math.round(Number(form[key] || 0) * 100)
    }, 0)

  const gross = sum(earnings)
  const deduction = sum(deductions)

  return {
    grossSalary: gross / 100,
    totalDeductions: deduction / 100,
    netSalary: (gross - deduction) / 100
  }
}