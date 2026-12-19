import toast from "react-hot-toast"
import api from "../services/api"
export function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
export function safeCell(value) {
  const s = String(value ?? "")
  return /^[\s\p{Cc}]*[=+@-]/u.test(s) ? "'" + s : s
}
export function csv(rows) {
  return rows
    .map((row) => row.map((v) => '"' + safeCell(v).replaceAll('"', '""') + '"').join(","))
    .join("\r\n")
}
export async function exportReport(type, label, rows) {
  try {
    await api.post("/privacy/export", { type })
    if (type === "CSV") return download("VividNex.csv", csv(rows), "text/csv")
    if (type === "PDF") {
      const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")])
      const pdf = new jsPDF()
      pdf.setTextColor("#13458a")
      pdf.text("VividNex HRMS", 14, 18)
      pdf.setFontSize(11)
      pdf.text(label, 14, 28)
      autoTable(pdf, { head: [rows[0]], body: rows.slice(1), startY: 34 })
      return pdf.save("VividNex.pdf")
    }
    const { workbook } = await import("./workbook")
    download(
      "VividNex.xlsx",
      workbook(rows),
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
  } catch {
    toast.error("Unable to export. Check your session and try again.")
  }
}
