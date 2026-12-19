import { jsPDF } from "jspdf"

import { formatIndiaDate } from "./recruitmentUtils"

export async function downloadOfferLetter(offer) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
  doc.setFillColor(11, 27, 54)
  doc.rect(0, 0, 210, 37, "F")

  try {
    const response = await fetch("/vividnex-logo.jpeg")
    if (!response.ok) throw new Error("VividNex logo is unavailable")
    doc.addImage(new Uint8Array(await response.arrayBuffer()), "JPEG", 15, 5, 28, 27)
  } catch {
    doc.setTextColor(255, 255, 255)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(18)
    doc.text("VN", 22, 23)
  }

  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(22)
  doc.text("VividNex", 49, 18)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(9)
  doc.text("PEOPLE & CULTURE", 49, 26)

  const candidate = offer.application?.candidate
  const department = offer.department?.name || ""
  let y = 55
  doc.setTextColor(24, 39, 62)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(10)
  doc.text(`Date: ${formatIndiaDate(offer.createdAt)}`, 15, y)
  y += 14
  doc.setFont("helvetica", "bold")
  doc.setFontSize(12)
  doc.text(candidate?.name || "Candidate", 15, y)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(10)
  doc.text(candidate?.email || "", 15, y + 6)
  y += 22
  doc.setFont("helvetica", "bold")
  doc.setFontSize(15)
  doc.setTextColor(0, 60, 130)
  doc.text("LETTER OF OFFER", 15, y)
  y += 12

  const paragraphs = [
    `Dear ${candidate?.name || "Candidate"},`,
    `We are pleased to offer you the position of ${offer.designation} in the ${department} department at VividNex.`,
    `Your annual compensation will be ${new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(offer.salary)}. The salary structure is described below.`,
    offer.salaryStructure || "Compensation will be administered in accordance with company policy.",
    `Your proposed joining date is ${formatIndiaDate(offer.joiningDate)}. This offer is valid until ${formatIndiaDate(offer.expiresAt)}.`,
    `You will report to ${offer.reportingManager?.name || "your assigned reporting manager"}.`,
    "Please contact the VividNex People & Culture team to confirm your acceptance. This document is a generated offer preview and is not sent automatically."
  ]

  doc.setTextColor(48, 61, 80)
  doc.setFontSize(10)
  paragraphs.forEach((paragraph) => {
    const lines = doc.splitTextToSize(paragraph, 180)
    doc.text(lines, 15, y)
    y += lines.length * 5 + 6
  })

  y = Math.max(y + 8, 226)
  doc.setDrawColor(190, 205, 224)
  doc.line(15, y, 195, y)
  doc.setTextColor(105, 118, 138)
  doc.setFontSize(8)
  doc.text("VividNex HRMS | Confidential offer document", 105, y + 8, { align: "center" })
  doc.save(`VividNex-Offer-${offer.application?.candidate?.candidateId || "Candidate"}.pdf`)
}
