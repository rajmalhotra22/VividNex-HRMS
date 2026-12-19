function calculateSalary(data) {

  const fields = [
    "basicSalary",
    "hra",
    "medicalAllowance",
    "travelAllowance",
    "specialAllowance",
    "arrears", "overtimePay", "professionalTax",
    "bonus",
    "incentives",
    "pf",
    "esi",
    "tds",
    "lossOfPay",
    "otherDeductions"
  ]

  const amounts = {}

  for (const field of fields) {

    const value = data[field] ?? 0

    if (
      typeof value !== "number" &&
      typeof value !== "string"
    ) {

      throw new Error("Invalid salary amount")

    }

    const text = String(value).trim() || "0"

    if (!/^\d{1,9}(\.\d{1,2})?$/.test(text)) {

      throw new Error(
        "Amounts must be positive with maximum two decimal places"
      )

    }

    const [rupees, decimal = ""] = text.split(".")

    amounts[field] =
      Number(rupees) * 100 +
      Number(decimal.padEnd(2, "0"))

  }

  if (amounts.basicSalary <= 0) {

    throw new Error(
      "Basic salary must be greater than zero"
    )

  }

  const totalAllowances =
    amounts.hra +
    amounts.medicalAllowance +
    amounts.travelAllowance +
    amounts.specialAllowance +
    amounts.arrears + amounts.overtimePay +
    amounts.bonus +
    amounts.incentives

  const grossSalary =
    amounts.basicSalary + totalAllowances

  const totalDeductions =
    amounts.professionalTax +
    amounts.pf +
    amounts.esi +
    amounts.tds +
    amounts.lossOfPay +
    amounts.otherDeductions

  const netSalary =
    grossSalary - totalDeductions

  if (netSalary < 0) {

    throw new Error(
      "Deductions cannot exceed gross salary"
    )

  }

  const salary = {}

  for (const field of fields) {

    salary[field] = amounts[field] / 100

  }

  return {
    ...salary,

    totalAllowances: totalAllowances / 100,

    grossSalary: grossSalary / 100,

    totalDeductions: totalDeductions / 100,

    netSalary: netSalary / 100
  }
}

module.exports = calculateSalary