import { jsPDF } from "jspdf"

import { autoTable } from "jspdf-autotable"

function money(amount) {

  return Number(amount || 0).toLocaleString(
    "en-IN",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }
  )
}

async function downloadPayslip(payroll) {

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  })

  const monthName = new Date(
    `${payroll.month}-01T00:00:00Z`
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  })

  // Header

  doc.setFillColor(0, 43, 91)

  doc.rect(0, 0, 210, 39, "F")

  try {

    const response = await fetch(
      "/vividnex-logo.jpeg"
    )

    if (!response.ok) {
      throw new Error("Logo unavailable")
    }

    const buffer = await response.arrayBuffer()

    const logo = new Uint8Array(buffer)

    doc.addImage(
      logo,
      "JPEG",
      14,
      6,
      27,
      27
    )

  } catch {

    doc.setTextColor(255, 255, 255)

    doc.setFontSize(18)

    doc.text("VN", 21, 22)

  }

  doc.setTextColor(255, 255, 255)

  doc.setFont("helvetica", "bold")

  doc.setFontSize(22)

  doc.text("VividNex", 48, 17)

  doc.setFont("helvetica", "normal")

  doc.setFontSize(10)

  doc.text(
    "Inspiring Digital Excellence",
    48,
    25
  )

  doc.setFont("helvetica", "bold")

  doc.setFontSize(14)

  doc.text(
    "SALARY SLIP",
    195,
    16,
    { align: "right" }
  )

  doc.setFont("helvetica", "normal")

  doc.setFontSize(11)

  doc.text(
    monthName,
    195,
    25,
    { align: "right" }
  )

  // Employee Information

  doc.setTextColor(0, 43, 91)

  doc.setFont("helvetica", "bold")

  doc.setFontSize(13)

  doc.text(
    "Employee Information",
    14,
    51
  )

  autoTable(doc, {

    startY: 56,

    theme: "grid",

    body: [
      [
        "Employee Name",
        payroll.employeeName,
        "Employee ID",
        payroll.employeeId
      ],

      [
        "Department",
        payroll.department || "-",
        "Designation",
        payroll.designation || "-"
      ],

      [
        "Salary Month",
        monthName,
        "Payment Status",
        payroll.status
      ],

      [
        "Payment Mode",
        payroll.paymentMode || "-",
        "Payment Date",
        payroll.paymentDate
          ? new Date(
              payroll.paymentDate
            ).toLocaleDateString("en-IN", {
              timeZone: "Asia/Kolkata"
            })
          : "-"
      ]
    ],

    styles: {
      fontSize: 9,
      cellPadding: 3.5,
      textColor: [35, 50, 70],
      lineColor: [220, 228, 238],
      lineWidth: 0.2
    },

    columnStyles: {

      0: {
        fontStyle: "bold",
        fillColor: [239, 246, 255]
      },

      2: {
        fontStyle: "bold",
        fillColor: [239, 246, 255]
      }
    }
  })

  // Salary Details

  const salaryStartY =
    doc.lastAutoTable.finalY + 13

  doc.setTextColor(0, 43, 91)

  doc.setFontSize(13)

  doc.setFont("helvetica", "bold")

  doc.text(
    "Salary Breakdown (INR)",
    14,
    salaryStartY
  )

  autoTable(doc, {

    startY: salaryStartY + 5,

    theme: "grid",

    head: [
      [
        "Earnings",
        "Amount",
        "Deductions",
        "Amount"
      ]
    ],

    body: [
      [
        "Basic Salary",
        money(payroll.basicSalary),
        "PF",
        money(payroll.pf)
      ],

      [
        "HRA",
        money(payroll.hra),
        "ESI",
        money(payroll.esi)
      ],

      [
        "Medical Allowance",
        money(payroll.medicalAllowance),
        "TDS",
        money(payroll.tds)
      ],

      [
        "Travel Allowance",
        money(payroll.travelAllowance),
        "Loss of Pay",
        money(payroll.lossOfPay)
      ],

      [
        "Special Allowance",
        money(payroll.specialAllowance),
        "Other Deductions",
        money(payroll.otherDeductions)
      ],

      [
        "Arrears",money(payroll.arrears||0),"Professional tax",money(payroll.professionalTax||0)
      ],
      ["Overtime pay",money(payroll.overtimePay||0),"",""],
      [
        "Bonus",
        money(payroll.bonus),
        "",
        ""
      ],

      [
        "Incentives",
        money(payroll.incentives),
        "",
        ""
      ]
    ],

    foot: [
      [
        "Gross Salary",
        money(payroll.grossSalary),
        "Total Deductions",
        money(payroll.totalDeductions)
      ]
    ],

    headStyles: {
      fillColor: [0, 82, 180],
      textColor: [255, 255, 255],
      fontStyle: "bold"
    },

    footStyles: {
      fillColor: [220, 235, 255],
      textColor: [0, 43, 91],
      fontStyle: "bold"
    },

    styles: {
      fontSize: 9,
      cellPadding: 3.5,
      lineColor: [220, 228, 238],
      lineWidth: 0.2
    },

    columnStyles: {

      1: {
        halign: "right"
      },

      3: {
        halign: "right"
      }
    }
  })

  // Net Salary

  let netY = doc.lastAutoTable.finalY + 10

  if (netY > 235) {

    doc.addPage()

    netY = 20

  }

  doc.setFillColor(230, 249, 240)

  doc.roundedRect(
    14,
    netY,
    182,
    23,
    3,
    3,
    "F"
  )

  doc.setTextColor(5, 120, 80)

  doc.setFont("helvetica", "bold")

  doc.setFontSize(13)

  doc.text(
    "NET SALARY",
    20,
    netY + 14
  )

  doc.setFontSize(17)

  doc.text(
    `INR ${money(payroll.netSalary)}`,
    190,
    netY + 14,
    { align: "right" }
  )

  if (payroll.reimbursementPaise > 0) {
    doc.setFontSize(9)
    doc.text(`Claims INR ${money(payroll.reimbursementPaise / 100)}    Combined INR ${money(payroll.netSalary + payroll.reimbursementPaise / 100)}`, 20, netY + 20)
  }

  // Payment Reference

  doc.setTextColor(80, 95, 115)

  doc.setFontSize(9)

  doc.setFont("helvetica", "normal")

  const reference =
    payroll.transactionReference || "Not recorded"

  doc.text(
    doc.splitTextToSize(
      `Payment Reference: ${reference}`,
      180
    ),
    14,
    netY + 34
  )

  if (payroll.status !== "Paid") {

    doc.setTextColor(190, 90, 20)

    doc.text(
      "Payment pending. This document is not proof of payment.",
      14,
      netY + 46
    )

  }

  // Footer

  doc.setDrawColor(210, 220, 235)

  doc.line(14, 269, 196, 269)

  doc.setTextColor(110, 125, 145)

  doc.setFontSize(9)

  doc.text(
    "This is a computer-generated salary statement.",
    105,
    277,
    { align: "center" }
  )

  doc.text(
    "VividNex HRMS | Confidential",
    105,
    284,
    { align: "center" }
  )

  doc.save(
    `VividNex-Payslip-${payroll.employeeId}-${payroll.month}.pdf`
  )
}

export default downloadPayslip