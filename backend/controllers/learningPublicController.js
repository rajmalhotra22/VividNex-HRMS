const LearningCertificate = require("../models/LearningCertificate")

exports.verifyCertificate = async (req, res) => {
  try {
    const token = req.params.token
    if (typeof token !== "string" || !/^[a-f\d]{64}$/i.test(token)) {
      return res.status(404).json({ success: true, valid: false, certificate: null })
    }
    const certificate = await LearningCertificate.findOne({
      verificationToken: token
    }).select("+verificationToken").lean()
    const active = certificate?.status === "Active" &&
      (!certificate.expiresAt || certificate.expiresAt > new Date())
    if (!active) {
      return res.status(404).json({ success: true, valid: false, certificate: null })
    }
    res.setHeader("Cache-Control", "no-store")
    res.json({
      success: true,
      valid: true,
      certificate: {
        certificateId: certificate.certificateId,
        learnerName: certificate.employeeName,
        courseTitle: certificate.courseTitle,
        completedAt: certificate.completedAt,
        expiresAt: certificate.expiresAt,
        issuer: "VividNex Learning & Development"
      }
    })
  } catch (error) {
    console.error("Certificate verification failed:", error.name)
    res.status(500).json({ success: false, message: "Unable to verify certificate" })
  }
}
