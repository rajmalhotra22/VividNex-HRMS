import { jsPDF } from "jspdf"
import { autoTable } from "jspdf-autotable"

function addPageFooter(doc) {
  const pageCount = doc.internal.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(`VividNex · Confidential · ${page} / ${pageCount}`, 196, 287, { align: "right" })
  }
}

async function addLogo(doc) {
  const response = await fetch("/vividnex-logo.jpeg")
  if (!response.ok) return false
  const logo = new Uint8Array(await response.arrayBuffer())
  doc.addImage(logo, "JPEG", 14, 10, 18, 18)
  return true
}

async function createPerformanceReportPdf(report) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
  doc.setFillColor(0, 43, 91)
  doc.rect(0, 0, 210, 38, "F")

  let hasLogo = false
  try {
    hasLogo = await addLogo(doc)
  } catch {
    hasLogo = false
  }

  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(19)
  doc.text("VividNex", hasLogo ? 39 : 14, 19)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(10)
  doc.text("Performance Management Report", hasLogo ? 39 : 14, 27)
  doc.setFontSize(8)
  doc.text(`Generated ${new Date().toLocaleDateString("en-IN")}`, 196, 27, { align: "right" })

  doc.setTextColor(15, 23, 42)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(12)
  doc.text(`Goal progress (${report.goals.length})`, 14, 49)
  autoTable(doc, {
    startY: 54,
    head: [["Employee", "Employee ID", "Department", "Cycle", "Goal", "Weight", "Progress", "Status"]],
    body: report.goals.map((goal) => [
      goal.employee?.name || "—",
      goal.employee?.employeeId || "—",
      goal.employee?.department || "—",
      goal.cycle || "—",
      goal.title || "—",
      `${goal.weight ?? 0}%`,
      `${goal.progress ?? 0}%`,
      goal.status || "—"
    ]),
    theme: "grid",
    styles: { fontSize: 7, cellPadding: 2, overflow: "linebreak" },
    headStyles: { fillColor: [30, 64, 175] },
    margin: { left: 14, right: 14 }
  })

  let reviewStartY = (doc.lastAutoTable?.finalY || 54) + 12
  if (reviewStartY > 265) {
    doc.addPage()
    reviewStartY = 20
  }
  doc.setFont("helvetica", "bold")
  doc.setFontSize(12)
  doc.text(`Finalized manager reviews (${report.reviews.length})`, 14, reviewStartY)
  autoTable(doc, {
    startY: reviewStartY + 5,
    head: [["Employee", "Employee ID", "Department", "Cycle", "Score", "Finalized", "Strengths", "Growth areas"]],
    body: report.reviews.map((review) => [
      review.employee?.name || "—",
      review.employee?.employeeId || "—",
      review.employee?.department || "—",
      review.cycle || "—",
      review.score ?? "—",
      review.finalizedAt
        ? new Date(review.finalizedAt).toLocaleDateString("en-IN")
        : "—",
      review.strengths || "—",
      review.improvementAreas || "—"
    ]),
    theme: "grid",
    styles: { fontSize: 7, cellPadding: 2, overflow: "linebreak" },
    headStyles: { fillColor: [30, 64, 175] },
    margin: { left: 14, right: 14 }
  })

  addPageFooter(doc)
  return doc
}

async function downloadPerformanceReport(report) {
  const doc = await createPerformanceReportPdf(report)
  doc.save("vividnex-performance-report.pdf")
}

export { createPerformanceReportPdf }
export default downloadPerformanceReport
