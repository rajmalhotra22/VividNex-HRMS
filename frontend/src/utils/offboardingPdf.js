import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"

const navy = [11, 27, 54]
const royalBlue = [37, 99, 235]
const muted = [100, 116, 139]

async function loadLogoData() {
  const response = await fetch("/vividnex-logo.jpeg")
  if (!response.ok) throw new Error("VividNex logo could not be loaded for the exit document")
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error("VividNex logo could not be prepared for the exit document"))
    reader.readAsDataURL(blob)
  })
}

function formatDate(value) {
  if (!value) return "—"
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return "—"
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  }).format(date)
}

function inrFromPaise(amount) {
  const rupees = amount / 100
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  }).format(rupees)
}

export async function createOffboardingPdf(documentRecord) {
  if (!documentRecord?.contentSnapshot || documentRecord.status !== "Issued") {
    throw new Error("Only an authenticated, issued exit document can be downloaded")
  }
  const snapshot = documentRecord.contentSnapshot
  if (!snapshot.employeeName || !snapshot.employeeId || !snapshot.lastWorkingDate) {
    throw new Error("The issued exit document is missing approved employee details")
  }
  const logo = await loadLogoData()
  const pdf = new jsPDF({ format: "a4", unit: "mm" })
  const width = pdf.internal.pageSize.getWidth()
  const margin = 18

  pdf.setFillColor(...navy)
  pdf.rect(0, 0, width, 34, "F")
  pdf.addImage(logo, "JPEG", margin, 7, 20, 20)
  pdf.setTextColor(255, 255, 255)
  pdf.setFont("helvetica", "bold")
  pdf.setFontSize(18)
  pdf.text("VividNex", margin + 26, 16)
  pdf.setFont("helvetica", "normal")
  pdf.setFontSize(9)
  pdf.text("HUMAN RESOURCES", margin + 26, 23)

  pdf.setTextColor(...navy)
  pdf.setFont("helvetica", "bold")
  pdf.setFontSize(15)
  pdf.text(documentRecord.documentType.toUpperCase(), margin, 47)
  pdf.setFont("helvetica", "normal")
  pdf.setFontSize(9)
  pdf.setTextColor(...muted)
  pdf.text(`Version ${documentRecord.version}`, margin, 54)
  pdf.text(`Issue date: ${formatDate(snapshot.issueDate)}`, width - margin, 54, { align: "right" })

  pdf.setTextColor(30, 41, 59)
  pdf.setFontSize(10)
  pdf.text(`To: ${snapshot.employeeName}`, margin, 67)
  pdf.text(`Employee ID: ${snapshot.employeeId}`, margin, 74)

  let finalY = 84
  if (documentRecord.documentType === "Settlement Statement") {
    autoTable(pdf, {
      startY: finalY,
      head: [["Description", "Type", "Amount"]],
      body: (snapshot.lineItems || []).map((item) => [
        item.description,
        item.kind,
        inrFromPaise(item.amountPaise)
      ]),
      theme: "grid",
      headStyles: { fillColor: royalBlue, textColor: [255, 255, 255] },
      bodyStyles: { textColor: [51, 65, 85], fontSize: 9 },
      margin: { left: margin, right: margin }
    })
    finalY = pdf.lastAutoTable.finalY + 9
    autoTable(pdf, {
      startY: finalY,
      body: [
        ["Gross earnings", inrFromPaise(snapshot.grossEarningsPaise)],
        ["Total deductions", inrFromPaise(snapshot.totalDeductionsPaise)],
        ["Net settlement", inrFromPaise(snapshot.netSettlementPaise)]
      ],
      theme: "plain",
      bodyStyles: { textColor: [30, 41, 59], fontSize: 10, fontStyle: "bold" },
      margin: { left: margin, right: margin }
    })
    finalY = pdf.lastAutoTable.finalY + 13
  } else {
    const paragraphs = documentRecord.documentType === "Experience Letter"
      ? [
          `This is to certify that ${snapshot.employeeName} (Employee ID ${snapshot.employeeId}) was employed by VividNex as ${snapshot.designation || "an employee"} in the ${snapshot.department || "assigned"} department.`,
          `The employment period recorded in HR records is from ${formatDate(snapshot.joiningDate)} to ${formatDate(snapshot.lastWorkingDate)}.`,
          "We thank the employee for their contribution and wish them well in their future endeavors."
        ]
      : documentRecord.documentType === "Relieving Letter"
        ? [
            `This letter confirms that ${snapshot.employeeName} (Employee ID ${snapshot.employeeId}) was relieved from their role as ${snapshot.designation || "an employee"} in the ${snapshot.department || "assigned"} department, effective ${formatDate(snapshot.lastWorkingDate)}.`,
            "The authorized exit workflow has been completed. This document does not contain a fabricated electronic signature."
          ]
        : [
            `This certifies the service details currently recorded for ${snapshot.employeeName} (Employee ID ${snapshot.employeeId}).`,
            `Role: ${snapshot.designation || "—"} · Department: ${snapshot.department || "—"}.`,
            `Joining date: ${formatDate(snapshot.joiningDate)} · Last working date: ${formatDate(snapshot.lastWorkingDate)}.`
          ]
    for (const paragraph of paragraphs) {
      const lines = pdf.splitTextToSize(paragraph, width - margin * 2)
      pdf.text(lines, margin, finalY)
      finalY += lines.length * 5 + 7
    }
    autoTable(pdf, {
      startY: finalY,
      head: [["Employee information", "Approved record"]],
      body: [
        ["Designation", snapshot.designation || "—"],
        ["Department", snapshot.department || "—"],
        ["Joining date", formatDate(snapshot.joiningDate)],
        ["Last working date", formatDate(snapshot.lastWorkingDate)],
        ["Exit type", snapshot.exitType]
      ],
      theme: "grid",
      headStyles: { fillColor: royalBlue, textColor: [255, 255, 255] },
      bodyStyles: { textColor: [51, 65, 85], fontSize: 9 },
      margin: { left: margin, right: margin }
    })
    finalY = pdf.lastAutoTable.finalY + 13
  }

  pdf.setFont("helvetica", "normal")
  pdf.setFontSize(8)
  pdf.setTextColor(...muted)
  const footer = "Confidential — intended for the employee and authorized VividNex personnel. This document records approved HR data and does not represent a digital signature or initiate a payment."
  const footerLines = pdf.splitTextToSize(footer, width - margin * 2)
  pdf.text(footerLines, margin, Math.min(finalY, 268))
  pdf.setDrawColor(226, 232, 240)
  pdf.line(margin, 282, width - margin, 282)
  pdf.setFontSize(7)
  pdf.text(`VividNex HRMS · ${documentRecord.documentType} · Version ${documentRecord.version}`, margin, 288)
  pdf.text(`Issued ${formatDate(documentRecord.issuedAt)}`, width - margin, 288, { align: "right" })
  return pdf.output("blob")
}
