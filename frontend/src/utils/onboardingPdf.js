import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"

const navy = [11, 27, 54]
const royalBlue = [37, 99, 235]
const muted = [100, 116, 139]

async function loadLogoData() {
  const response = await fetch("/vividnex-logo.jpeg")
  if (!response.ok) throw new Error("VividNex logo could not be loaded for the official document")
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error("VividNex logo could not be prepared for the official document"))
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

function employeeRows(employee) {
  return [
    ["Employee name", employee.name],
    ["Employee ID", employee.employeeId],
    ["Designation", employee.designation],
    ["Department", employee.department],
    ["Joining date", formatDate(employee.joiningDate)],
    ["Employment type", employee.employmentType],
    ["Office location", employee.officeLocation],
    ["Official email", employee.email]
  ]
}

export async function createOnboardingPdf(record, logoData) {
  if (!record?.snapshot || !record.referenceNumber || !record.type) {
    throw new Error("The authorized onboarding document record is incomplete")
  }
  const logo = logoData || await loadLogoData()
  const { snapshot } = record
  const doc = new jsPDF({ format: "a4", unit: "mm" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 17

  doc.setFillColor(...navy)
  doc.rect(0, 0, pageWidth, 34, "F")
  doc.addImage(logo, "JPEG", margin, 7, 20, 20)
  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(18)
  doc.text("VividNex", margin + 26, 16)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(9)
  doc.text("HUMAN RESOURCES", margin + 26, 23)
  doc.setTextColor(...navy)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(15)
  doc.text(record.type.toUpperCase(), margin, 46)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(9)
  doc.setTextColor(...muted)
  doc.text(`Reference: ${record.referenceNumber}  ·  Version ${record.version}`, margin, 53)
  doc.text(`Issue date: ${formatDate(record.issuedAt || snapshot.issuedAt)}`, pageWidth - margin, 53, { align: "right" })

  const employee = snapshot.employee || {}
  let y = 64
  if (record.type === "Joining Letter") {
    doc.setTextColor(30, 41, 59)
    doc.setFontSize(10)
    doc.text(`Dear ${employee.name || "Employee"},`, margin, y)
    y += 9
    const paragraphs = [
      `We are pleased to welcome you to VividNex as ${employee.designation || "a team member"} in the ${employee.department || "assigned"} department.`,
      `Your joining date is ${formatDate(employee.joiningDate)}${employee.officeLocation ? ` at ${employee.officeLocation}` : ""}.`,
      "Please contact your assigned Human Resources representative if you need assistance with your joining formalities."
    ]
    for (const paragraph of paragraphs) {
      const lines = doc.splitTextToSize(paragraph, pageWidth - margin * 2)
      doc.text(lines, margin, y)
      y += lines.length * 5 + 6
    }
  } else if (record.type === "Probation Confirmation Letter") {
    doc.setTextColor(30, 41, 59)
    doc.setFontSize(10)
    doc.text(`Dear ${employee.name || "Employee"},`, margin, y)
    y += 9
    const paragraph = `VividNex confirms that your probation review was approved on ${formatDate(snapshot.probation?.confirmedAt)}. This letter records the authorized decision and does not contain a fabricated signature.`
    const lines = doc.splitTextToSize(paragraph, pageWidth - margin * 2)
    doc.text(lines, margin, y)
    y += lines.length * 5 + 6
  }

  const rows = employeeRows(employee)
  autoTable(doc, {
    startY: y,
    head: [["Employee information", "Details"]],
    body: rows,
    theme: "grid",
    headStyles: { fillColor: royalBlue, textColor: [255, 255, 255], fontStyle: "bold" },
    bodyStyles: { textColor: [51, 65, 85], fontSize: 9, cellPadding: 3 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: margin, right: margin }
  })

  if (record.type === "Asset Acknowledgement" && snapshot.assets?.length) {
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 9,
      head: [["Asset ID", "Asset", "Category", "Status", "Acknowledged"]],
      body: snapshot.assets.map((asset) => [
        asset.assetId,
        asset.assetName,
        asset.category,
        asset.status,
        formatDate(asset.acknowledgedAt)
      ]),
      theme: "grid",
      headStyles: { fillColor: royalBlue, textColor: [255, 255, 255] },
      bodyStyles: { textColor: [51, 65, 85], fontSize: 8 },
      margin: { left: margin, right: margin }
    })
  }

  if (record.type === "Document Verification Summary" && snapshot.documents?.length) {
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 9,
      head: [["Document category", "Verification status", "Version", "Expiry"]],
      body: snapshot.documents.map((item) => [
        item.category,
        item.status,
        item.currentVersion,
        formatDate(item.expiryDate)
      ]),
      theme: "grid",
      headStyles: { fillColor: royalBlue, textColor: [255, 255, 255] },
      bodyStyles: { textColor: [51, 65, 85], fontSize: 8 },
      margin: { left: margin, right: margin }
    })
  }

  if (record.type === "Onboarding Completion Report") {
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 9,
      head: [["Completion item", "Status"]],
      body: [
        ["Onboarding workflow", snapshot.status],
        ["Verified documents", `${snapshot.documents.filter((item) => item.status === "Verified").length} / ${snapshot.documents.length}`],
        ["Acknowledged assets", `${snapshot.assets.filter((item) => item.status === "Acknowledged").length} / ${snapshot.assets.length}`]
      ],
      theme: "grid",
      headStyles: { fillColor: royalBlue, textColor: [255, 255, 255] },
      bodyStyles: { textColor: [51, 65, 85], fontSize: 9 },
      margin: { left: margin, right: margin }
    })
  }

  doc.setFontSize(8)
  doc.setTextColor(...muted)
  const footer = `Authorized approval recorded by ${snapshot.authorizedApprover?.name || "VividNex HR"} (${snapshot.authorizedApprover?.role || "Authorized approver"}). No electronic signature is represented by this document.`
  const footerLines = doc.splitTextToSize(footer, pageWidth - margin * 2)
  const footerY = Math.min(doc.lastAutoTable.finalY + 13, 270)
  doc.text(footerLines, margin, footerY)
  doc.setDrawColor(226, 232, 240)
  doc.line(margin, 282, pageWidth - margin, 282)
  doc.setFontSize(7)
  doc.text("Confidential — intended for the employee and authorized VividNex personnel.", margin, 288)
  doc.text(`Document ${record.referenceNumber}`, pageWidth - margin, 288, { align: "right" })

  return doc.output("blob")
}

export { formatDate as formatOnboardingDate }
