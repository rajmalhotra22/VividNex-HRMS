import jsPDF from "jspdf"
import QRCode from "qrcode"
import logoUrl from "../assets/vividnex-logo.jpeg"

async function imageAsDataUrl(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error("Unable to load the VividNex logo")
  const image = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error("Unable to read the VividNex logo"))
    reader.readAsDataURL(image)
  })
}

function formatDate(value) {
  if (!value) return "No expiry"
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  }).format(new Date(value))
}

export async function downloadLearningCertificate(certificate) {
  if (!certificate?.verificationToken) {
    throw new Error("This certificate does not include a verification link")
  }
  const verificationUrl = `${window.location.origin}/verify-certificate/${certificate.verificationToken}`
  const [logo, qr] = await Promise.all([
    imageAsDataUrl(logoUrl),
    QRCode.toDataURL(verificationUrl, { width: 220, margin: 1, errorCorrectionLevel: "M" })
  ])
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" })
  const width = pdf.internal.pageSize.getWidth()
  const height = pdf.internal.pageSize.getHeight()

  pdf.setFillColor(248, 250, 252)
  pdf.rect(0, 0, width, height, "F")
  pdf.setDrawColor(37, 99, 235)
  pdf.setLineWidth(1.2)
  pdf.roundedRect(12, 12, width - 24, height - 24, 4, 4)
  pdf.setDrawColor(203, 213, 225)
  pdf.setLineWidth(0.35)
  pdf.roundedRect(16, 16, width - 32, height - 32, 3, 3)
  pdf.addImage(logo, "JPEG", width / 2 - 18, 22, 36, 18)
  pdf.setTextColor(30, 64, 175)
  pdf.setFont("helvetica", "bold")
  pdf.setFontSize(11)
  pdf.text("VIVIDNEX LEARNING & DEVELOPMENT", width / 2, 48, { align: "center" })
  pdf.setTextColor(15, 23, 42)
  pdf.setFontSize(28)
  pdf.text("Certificate of Completion", width / 2, 68, { align: "center" })
  pdf.setFont("helvetica", "normal")
  pdf.setTextColor(71, 85, 105)
  pdf.setFontSize(12)
  pdf.text("This certifies that", width / 2, 83, { align: "center" })
  pdf.setTextColor(15, 23, 42)
  pdf.setFont("helvetica", "bold")
  pdf.setFontSize(24)
  pdf.text(pdf.splitTextToSize(certificate.employeeName || "Learner", 190), width / 2, 98, { align: "center" })
  pdf.setFont("helvetica", "normal")
  pdf.setTextColor(71, 85, 105)
  pdf.setFontSize(12)
  pdf.text("has successfully completed the learning course", width / 2, 116, { align: "center" })
  pdf.setFont("helvetica", "bold")
  pdf.setTextColor(37, 99, 235)
  pdf.setFontSize(19)
  pdf.text(pdf.splitTextToSize(certificate.courseTitle || "Learning Course", 210), width / 2, 130, { align: "center" })
  pdf.setFont("helvetica", "normal")
  pdf.setTextColor(71, 85, 105)
  pdf.setFontSize(10)
  pdf.text(`Completed ${formatDate(certificate.completedAt)}  ·  Certificate ${certificate.certificateId}`, width / 2, 150, { align: "center" })
  pdf.setFontSize(9)
  pdf.text(`Instructor: ${certificate.instructorName || "VividNex Learning & Development"}  ·  Duration: ${Math.round((certificate.durationMinutes || 0) / 60)} hours`, width / 2, 158, { align: "center" })
  pdf.addImage(qr, "PNG", width - 48, height - 50, 25, 25)
  pdf.setFontSize(7)
  pdf.text("Scan to verify", width - 35.5, height - 21, { align: "center" })
  pdf.setFontSize(8)
  pdf.text("Verified through the VividNex certificate registry", 22, height - 20)
  pdf.save(`${certificate.certificateId || "learning-certificate"}.pdf`)
}
