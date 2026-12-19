const crypto = require("node:crypto")
const fs = require("node:fs/promises")
const mongoose = require("mongoose")
const User = require("../models/User")
const Onboarding = require("../models/Onboarding")
const EmployeeDocument = require("../models/EmployeeDocument")
const EmployeeBankDetails = require("../models/EmployeeBankDetails")
const CompanyPolicy = require("../models/CompanyPolicy")
const PolicyAcknowledgement = require("../models/PolicyAcknowledgement")
const AssetAllocation = require("../models/AssetAllocation")
const ProbationReview = require("../models/ProbationReview")
const OnboardingGeneratedDocument = require("../models/OnboardingGeneratedDocument")
const {
  getOnboardingFilePath,
  removeOnboardingFile,
  saveOnboardingFile
} = require("../services/onboardingStorage")
const { encryptAccountNumber, getEncryptionKey } = require("../services/onboardingBankEncryption")
const {
  actorId,
  addActivity,
  canAccessOnboarding,
  isHrOrAdmin,
  sanitizeAuditNote
} = require("../services/onboardingService")
const {
  validateAssetAllocation,
  validateBankDetails,
  calculateProbationEndDate
} = require("../utils/onboardingRules")

function fail(res, status, message) {
  return res.status(status).json({ success: false, message })
}

function validId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id)
}

async function findAccessibleOnboarding(req, id, { documents = false, bank = false } = {}) {
  const isOwnLookup = (id === "me" || !id) && req.user.role === "Employee"
  if (!isOwnLookup && !validId(id)) return { error: ["Invalid onboarding ID", 400] }
  const onboarding = isOwnLookup
    ? await Onboarding.findOne({ employee: actorId(req.user) }).sort({ createdAt: -1 })
    : await Onboarding.findById(id)
  if (!onboarding) return { error: ["Onboarding record not found", 404] }
  if (bank && req.user.role === "Manager") return { error: ["Managers cannot access employee bank information", 403] }
  if (documents && !(
    isHrOrAdmin(req.user) ||
    (req.user.role === "Employee" && String(onboarding.employee) === String(actorId(req.user)))
  )) return { error: ["Access denied", 403] }
  if (!await canAccessOnboarding(onboarding, req.user)) return { error: ["Access denied", 403] }
  return { onboarding }
}

function documentSummary(document) {
  return {
    _id: document._id,
    category: document.category,
    required: document.required,
    expiryDate: document.expiryDate,
    status: document.status,
    currentVersion: document.currentVersion,
    versions: document.versions.map((version, index) => ({
      version: index + 1,
      originalName: version.originalName,
      mimeType: version.mimeType,
      size: version.size,
      uploadedAt: version.uploadedAt,
      expiryDate: version.expiryDate,
      status: version.status,
      verifiedAt: version.verifiedAt,
      remarks: version.remarks
    })),
    history: document.history
  }
}

function bankSummary(bank) {
  return {
    _id: bank._id,
    accountHolderName: bank.accountHolderName,
    bankName: bank.bankName,
    maskedAccountNumber: bank.lastFour ? `****${bank.lastFour}` : "****",
    ifscCode: bank.ifscCode,
    branchName: bank.branchName,
    accountType: bank.accountType,
    status: bank.status,
    verifiedAt: bank.verifiedAt,
    verificationRemarks: bank.verificationRemarks,
    history: bank.history
  }
}

function safeFilename(value) {
  return String(value || "onboarding-document")
    .replace(/[^\w.-]+/g, "_")
    .slice(0, 100)
}

async function removeSavedFileAfterFailure(key) {
  if (!key) return
  try {
    await removeOnboardingFile(key)
  } catch (error) {
    console.error("Onboarding private file cleanup error:", error.name)
  }
}

async function getOwnerOnboarding(req) {
  return Onboarding.findOne({ employee: actorId(req.user) }).sort({ createdAt: -1 })
}

exports.getDocuments = async (req, res) => {
  try {
    let onboarding
    if (req.params.id === "me" || (!req.params.id && req.user.role === "Employee")) onboarding = await getOwnerOnboarding(req)
    else {
      const result = await findAccessibleOnboarding(req, req.params.id, { documents: true })
      if (result.error) {
        const [message, status] = result.error
        return fail(res, status, message)
      }
      onboarding = result.onboarding
    }
    if (!onboarding) return res.json({ success: true, documents: [] })
    if (!isHrOrAdmin(req.user) && String(onboarding.employee) !== String(actorId(req.user))) {
      return fail(res, 403, "Access denied")
    }
    const documents = await EmployeeDocument.find({ onboarding: onboarding._id }).sort({ category: 1 })
    for (const document of documents) {
      if (document.expiryDate && new Date(document.expiryDate) < new Date() &&
          document.status !== "Expired") {
        document.status = "Expired"
        document.history.push({ action: "Document expired", actor: actorId(req.user) })
        await document.save()
      }
    }
    return res.json({
      success: true,
      requiredDocuments: onboarding.templateSnapshot.requiredDocuments,
      documents: documents.map(documentSummary)
    })
  } catch (error) {
    console.error("Onboarding documents list error:", error.name)
    return fail(res, 500, "Unable to load onboarding documents")
  }
}

exports.uploadDocument = async (req, res) => {
  let savedFile
  try {
    const result = await findAccessibleOnboarding(req, req.params.id, { documents: true })
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding } = result
    if (!isHrOrAdmin(req.user) && String(onboarding.employee) !== String(actorId(req.user))) {
      return fail(res, 403, "Access denied")
    }
    if (!onboarding.active) return fail(res, 409, "Documents cannot be changed after onboarding closes")
    const category = String(req.body.category || "").trim().slice(0, 100)
    if (!category) return fail(res, 400, "Choose a document category")
    const allowed = new Set([
      ...(onboarding.templateSnapshot.requiredDocuments || []).map((item) => item.category),
      "Profile Photograph",
      "Resume",
      "Identity Proof",
      "Address Proof",
      "Educational Certificates",
      "Experience Letter",
      "Relieving Letter",
      "Offer Acceptance",
      "Bank Supporting Document",
      "Training Certificates",
      "Other Authorized Documents"
    ])
    if (!allowed.has(category)) return fail(res, 400, "This document category is not enabled for onboarding")
    const expiryDate = req.body.expiryDate ? new Date(req.body.expiryDate) : null
    if (req.body.expiryDate && !Number.isFinite(expiryDate.getTime())) {
      return fail(res, 400, "Enter a valid document expiry date")
    }
    savedFile = await saveOnboardingFile(req.file)
    const required = onboarding.templateSnapshot.requiredDocuments.some((item) =>
      item.category === category && item.required
    )
    let document = await EmployeeDocument.findOne({ onboarding: onboarding._id, category })
    const version = {
      ...savedFile,
      storageKey: savedFile.key,
      uploadedBy: actorId(req.user),
      uploadedAt: new Date(),
      expiryDate,
      status: "Pending Verification"
    }
    if (document) {
      document.versions.push(version)
      document.currentVersion = document.versions.length
      document.expiryDate = expiryDate
      document.status = "Pending Verification"
      document.history.push({ action: "Document replaced", actor: actorId(req.user) })
    } else {
      document = new EmployeeDocument({
        employee: onboarding.employee,
        onboarding: onboarding._id,
        category,
        required,
        expiryDate,
        status: "Pending Verification",
        currentVersion: 1,
        versions: [version],
        history: [{ action: "Document uploaded", actor: actorId(req.user) }]
      })
    }
    await document.save()
    addActivity(onboarding, req.user, "Document Uploaded", "Pending Verification")
    await onboarding.save()
    return res.status(201).json({
      success: true,
      message: "Document uploaded for verification",
      document: documentSummary(document)
    })
  } catch (error) {
    await removeSavedFileAfterFailure(savedFile?.key)
    if (error.code === 11000) return fail(res, 409, "A document in this category was uploaded at the same time; refresh and try again")
    if (error.status) return fail(res, error.status, error.message)
    console.error("Onboarding document upload error:", error.name)
    return fail(res, 500, "Unable to upload onboarding document")
  }
}

exports.downloadDocument = async (req, res) => {
  try {
    if (!validId(req.params.documentId)) return fail(res, 400, "Invalid document ID")
    const document = await EmployeeDocument.findById(req.params.documentId)
    if (!document) return fail(res, 404, "Document not found")
    const onboarding = await Onboarding.findById(document.onboarding)
    if (!onboarding) return fail(res, 404, "Onboarding record not found")
    if (!isHrOrAdmin(req.user) &&
        !(req.user.role === "Employee" && String(onboarding.employee) === String(actorId(req.user)))) {
      return fail(res, 403, "Access denied")
    }
    const versionNumber = Number.parseInt(req.params.version, 10)
    if (!Number.isInteger(versionNumber) || versionNumber < 1 || versionNumber > document.versions.length) {
      return fail(res, 404, "Document version not found")
    }
    const version = document.versions[versionNumber - 1]
    const filePath = getOnboardingFilePath(version.storageKey)
    if (!filePath) return fail(res, 404, "Document file not found")
    const buffer = await fs.readFile(filePath)
    res.set({
      "Cache-Control": "private, no-store",
      "Content-Type": version.mimeType,
      "Content-Length": buffer.length,
      "Content-Disposition": `attachment; filename="${safeFilename(version.originalName)}"`
    })
    return res.send(buffer)
  } catch (error) {
    if (error.code === "ENOENT") return fail(res, 404, "Document file is unavailable")
    console.error("Onboarding document download error:", error.name)
    return fail(res, 500, "Unable to download onboarding document")
  }
}

exports.verifyDocument = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can verify onboarding documents")
  try {
    if (!validId(req.params.documentId)) return fail(res, 400, "Invalid document ID")
    const document = await EmployeeDocument.findById(req.params.documentId)
    if (!document) return fail(res, 404, "Document not found")
    const { status, remarks = "", version: versionNumber } = req.body
    if (!["Verified", "Rejected", "Resubmission Required"].includes(status)) {
      return fail(res, 400, "Choose a valid document decision")
    }
    if (status !== "Verified" && (typeof remarks !== "string" || remarks.trim().length < 8)) {
      return fail(res, 400, "Provide a clear reason for requesting document changes")
    }
    const index = versionNumber === undefined
      ? document.currentVersion - 1
      : Number(versionNumber) - 1
    if (!Number.isInteger(index) || index < 0 || index >= document.versions.length) {
      return fail(res, 404, "Document version not found")
    }
    const version = document.versions[index]
    version.status = status
    version.verifiedBy = actorId(req.user)
    version.verifiedAt = new Date()
    version.remarks = sanitizeAuditNote(remarks)
    if (index === document.currentVersion - 1) document.status = status
    document.history.push({
      action: `Document ${status.toLowerCase()}`,
      actor: actorId(req.user),
      reason: status === "Verified" ? "" : sanitizeAuditNote(remarks)
    })
    await document.save()
    const onboarding = await Onboarding.findById(document.onboarding)
    if (onboarding) {
      addActivity(onboarding, req.user, status === "Verified" ? "Document Verified" : "Document Rejected", status)
      await onboarding.save()
    }
    return res.json({ success: true, message: `Document marked ${status.toLowerCase()}`, document: documentSummary(document) })
  } catch (error) {
    console.error("Onboarding document verification error:", error.name)
    return fail(res, 400, "Unable to update document verification")
  }
}

exports.getBankDetails = async (req, res) => {
  try {
    let onboarding
    if (req.params.id === "me" || (!req.params.id && req.user.role === "Employee")) onboarding = await getOwnerOnboarding(req)
    else {
      const result = await findAccessibleOnboarding(req, req.params.id, { bank: true })
      if (result.error) {
        const [message, status] = result.error
        return fail(res, status, message)
      }
      onboarding = result.onboarding
    }
    if (!onboarding) return res.json({ success: true, bankDetails: null, configured: Boolean(process.env.ONBOARDING_BANK_ENCRYPTION_KEY) })
    if (req.user.role === "Manager" ||
        (!isHrOrAdmin(req.user) && String(onboarding.employee) !== String(actorId(req.user)))) {
      return fail(res, 403, "Access denied")
    }
    const bank = await EmployeeBankDetails.findOne({ employee: onboarding.employee })
      .select("+accountHolderName +bankName +lastFour +ifscCode +branchName +accountType +verificationRemarks +history")
    return res.json({
      success: true,
      configured: Boolean(process.env.ONBOARDING_BANK_ENCRYPTION_KEY),
      bankDetails: bank ? bankSummary(bank) : null
    })
  } catch (error) {
    console.error("Onboarding bank details read error:", error.name)
    return fail(res, 500, "Unable to load bank verification status")
  }
}

exports.submitBankDetails = async (req, res) => {
  let savedFile
  try {
    getEncryptionKey()
    const result = await findAccessibleOnboarding(req, req.params.id, { bank: true })
    if (result.error) {
      const [message, status] = result.error
      return fail(res, status, message)
    }
    const { onboarding } = result
    if (req.user.role === "Manager" ||
        (!isHrOrAdmin(req.user) && String(onboarding.employee) !== String(actorId(req.user)))) {
      return fail(res, 403, "Access denied")
    }
    if (!onboarding.active) return fail(res, 409, "Bank details cannot be changed after onboarding closes")
    if (!onboarding.templateSnapshot.collectBankDetails) {
      return fail(res, 403, "Bank detail collection is not enabled for this onboarding")
    }
    const validationError = validateBankDetails(req.body)
    if (validationError) return fail(res, 400, validationError)
    const supportingDocument = await EmployeeDocument.findOne({
      onboarding: onboarding._id,
      category: "Bank Supporting Document"
    }).select("status expiryDate")
    if (!req.file && (!supportingDocument ||
        !["Pending Verification", "Verified"].includes(supportingDocument.status) ||
        (supportingDocument.expiryDate && supportingDocument.expiryDate < new Date()))) {
      return fail(res, 400, "Upload a supporting bank document")
    }
    const accountNumber = String(req.body.accountNumber).replace(/\s/g, "")
    const encrypted = encryptAccountNumber(accountNumber)
    if (req.file) savedFile = await saveOnboardingFile(req.file)
    let supportingDocumentId = null
    if (savedFile) {
      const category = "Bank Supporting Document"
      let document = await EmployeeDocument.findOne({ onboarding: onboarding._id, category })
      const fileVersion = {
        storageKey: savedFile.key,
        originalName: savedFile.originalName,
        mimeType: savedFile.mimeType,
        size: savedFile.size,
        uploadedBy: actorId(req.user),
        status: "Pending Verification"
      }
      if (!document) {
        document = new EmployeeDocument({
          employee: onboarding.employee,
          onboarding: onboarding._id,
          category,
          required: onboarding.templateSnapshot.requiredDocuments.some((item) => item.category === category && item.required),
          versions: [fileVersion],
          currentVersion: 1,
          status: "Pending Verification",
          history: [{ action: "Bank supporting document uploaded", actor: actorId(req.user) }]
        })
      } else {
        document.versions.push(fileVersion)
        document.currentVersion = document.versions.length
        document.status = "Pending Verification"
        document.history.push({ action: "Bank supporting document replaced", actor: actorId(req.user) })
      }
      await document.save()
      supportingDocumentId = document._id
    }
    const existing = await EmployeeBankDetails.findOne({ employee: onboarding.employee })
    const record = existing || new EmployeeBankDetails({
      employee: onboarding.employee,
      onboarding: onboarding._id
    })
    record.accountHolderName = String(req.body.accountHolderName).trim()
    record.bankName = String(req.body.bankName).trim()
    record.encryptedAccountNumber = encrypted.ciphertext
    record.iv = encrypted.iv
    record.authTag = encrypted.authTag
    record.lastFour = accountNumber.slice(-4)
    record.ifscCode = String(req.body.ifscCode).trim().toUpperCase()
    record.branchName = String(req.body.branchName || "").trim()
    record.accountType = req.body.accountType
    if (supportingDocumentId) record.supportingDocument = supportingDocumentId
    record.status = "Pending Verification"
    record.verifiedBy = null
    record.verifiedAt = null
    record.verificationRemarks = ""
    record.history.push({
      action: existing ? "Bank details resubmitted" : "Bank details submitted",
      actor: actorId(req.user)
    })
    await record.save()
    addActivity(onboarding, req.user, "Bank Details Submitted", "Pending Verification")
    await onboarding.save()
    return res.status(201).json({
      success: true,
      message: "Bank details submitted for restricted HR verification",
      bankDetails: bankSummary(await EmployeeBankDetails.findById(record._id)
        .select("+accountHolderName +bankName +lastFour +ifscCode +branchName +accountType +verificationRemarks +history"))
    })
  } catch (error) {
    await removeSavedFileAfterFailure(savedFile?.key)
    if (error.status) return fail(res, error.status, error.message)
    if (error.code === 11000) return fail(res, 409, "Bank details already exist; refresh and retry")
    console.error("Onboarding bank submission error:", error.name)
    return fail(res, 500, "Unable to save bank details")
  }
}

exports.verifyBankDetails = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can verify bank details")
  try {
    if (!validId(req.params.id)) return fail(res, 400, "Invalid onboarding ID")
    const onboarding = await Onboarding.findById(req.params.id)
    if (!onboarding) return fail(res, 404, "Onboarding record not found")
    const bank = await EmployeeBankDetails.findOne({ employee: onboarding.employee })
    if (!bank) return fail(res, 404, "Bank details have not been submitted")
    const { status, remarks = "" } = req.body
    if (!["Verified", "Rejected", "Resubmission Required"].includes(status)) {
      return fail(res, 400, "Choose a valid bank verification decision")
    }
    if (status !== "Verified" && (typeof remarks !== "string" || remarks.trim().length < 8)) {
      return fail(res, 400, "Provide a clear verification remark")
    }
    bank.status = status
    bank.verifiedBy = actorId(req.user)
    bank.verifiedAt = new Date()
    bank.verificationRemarks = sanitizeAuditNote(remarks)
    bank.history.push({ action: `Bank details ${status.toLowerCase()}`, actor: actorId(req.user), remarks: sanitizeAuditNote(remarks) })
    await bank.save()
    addActivity(onboarding, req.user, "Bank Details Verification", status)
    await onboarding.save()
    return res.json({
      success: true,
      message: `Bank details marked ${status.toLowerCase()}`,
      bankDetails: bankSummary(await EmployeeBankDetails.findById(bank._id)
        .select("+accountHolderName +bankName +lastFour +ifscCode +branchName +accountType +verificationRemarks +history"))
    })
  } catch (error) {
    console.error("Onboarding bank verification error:", error.name)
    return fail(res, 400, "Unable to update bank verification")
  }
}

exports.getPolicies = async (req, res) => {
  try {
    if (!["Admin", "HR", "Employee"].includes(req.user.role)) return fail(res, 403, "Access denied")
    const policies = await CompanyPolicy.find({ active: req.user.role === "Employee" ? true : { $in: [true, false] } })
      .sort({ title: 1 })
    const onboarding = req.user.role === "Employee" ? await getOwnerOnboarding(req) : null
    const acknowledgements = onboarding
      ? await PolicyAcknowledgement.find({ onboarding: onboarding._id }).select("policy version acknowledgedAt").lean()
      : []
    return res.json({
      success: true,
      policies: policies.map((policy) => {
        const current = policy.versions.find((item) => item.version === policy.currentVersion)
        const assigned = onboarding?.templateSnapshot.requiredPolicies.find((item) =>
          String(item.policy) === String(policy._id)
        )
        const requiredVersion = assigned?.version || policy.currentVersion
        const visibleVersion = policy.versions.find((item) => item.version === requiredVersion)
        const ack = acknowledgements.find((item) =>
          String(item.policy) === String(policy._id) && item.version === requiredVersion
        )
        return {
          _id: policy._id,
          title: policy.title,
          description: policy.description,
          mandatoryForOnboarding: policy.mandatoryForOnboarding,
          active: policy.active,
          currentVersion: policy.currentVersion,
          assignedForOnboarding: Boolean(assigned || policy.mandatoryForOnboarding),
          version: visibleVersion ? {
            version: visibleVersion.version,
            content: visibleVersion.content,
            attachmentName: visibleVersion.attachmentName,
            effectiveDate: visibleVersion.effectiveDate,
            releaseNote: visibleVersion.releaseNote
          } : current ? { version: current.version } : null,
          acknowledgedAt: ack?.acknowledgedAt || null,
          acknowledged: Boolean(ack)
        }
      })
    })
  } catch (error) {
    console.error("Onboarding policies error:", error.name)
    return fail(res, 500, "Unable to load company policies")
  }
}

exports.createPolicy = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can manage company policies")
  let savedFile
  try {
    const title = String(req.body.title || "").trim()
    const content = String(req.body.content || "").trim()
    const effectiveDate = new Date(req.body.effectiveDate)
    if (!title || title.length > 160) return fail(res, 400, "Enter a valid policy title")
    if (!Number.isFinite(effectiveDate.getTime())) return fail(res, 400, "Enter a valid effective date")
    if (!content && !req.file) return fail(res, 400, "Provide policy content or a PDF attachment")
    if (req.file && req.file.mimetype !== "application/pdf") return fail(res, 400, "Policy attachments must be PDF files")
    if (req.file) savedFile = await saveOnboardingFile(req.file)
    const policy = await CompanyPolicy.create({
      title,
      description: String(req.body.description || "").trim().slice(0, 2000),
      active: true,
      mandatoryForOnboarding: req.body.mandatoryForOnboarding === "true" || req.body.mandatoryForOnboarding === true,
      currentVersion: 1,
      versions: [{
        version: 1,
        content,
        attachmentKey: savedFile?.key || "",
        attachmentName: savedFile?.originalName || "",
        effectiveDate,
        createdBy: actorId(req.user),
        releaseNote: String(req.body.releaseNote || "").trim().slice(0, 500)
      }],
      createdBy: actorId(req.user),
      updatedBy: actorId(req.user)
    })
    return res.status(201).json({ success: true, policy: { _id: policy._id, title: policy.title, currentVersion: policy.currentVersion } })
  } catch (error) {
    await removeSavedFileAfterFailure(savedFile?.key)
    if (error.status) return fail(res, error.status, error.message)
    console.error("Create onboarding policy error:", error.name)
    return fail(res, 500, "Unable to create company policy")
  }
}

exports.addPolicyVersion = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can manage company policies")
  let savedFile
  try {
    if (!validId(req.params.policyId)) return fail(res, 400, "Invalid policy ID")
    const policy = await CompanyPolicy.findById(req.params.policyId)
    if (!policy) return fail(res, 404, "Policy not found")
    const content = String(req.body.content || "").trim()
    const effectiveDate = new Date(req.body.effectiveDate)
    if (!Number.isFinite(effectiveDate.getTime())) return fail(res, 400, "Enter a valid effective date")
    if (!content && !req.file) return fail(res, 400, "Provide policy content or a PDF attachment")
    if (req.file && req.file.mimetype !== "application/pdf") return fail(res, 400, "Policy attachments must be PDF files")
    if (req.file) savedFile = await saveOnboardingFile(req.file)
    const version = policy.currentVersion + 1
    policy.versions.push({
      version,
      content,
      attachmentKey: savedFile?.key || "",
      attachmentName: savedFile?.originalName || "",
      effectiveDate,
      createdBy: actorId(req.user),
      releaseNote: String(req.body.releaseNote || "").trim().slice(0, 500)
    })
    policy.currentVersion = version
    policy.updatedBy = actorId(req.user)
    await policy.save()
    return res.status(201).json({ success: true, message: "Policy version published", version })
  } catch (error) {
    await removeSavedFileAfterFailure(savedFile?.key)
    console.error("Create policy version error:", error.name)
    return fail(res, 400, "Unable to publish policy version")
  }
}

exports.updatePolicy = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can manage company policies")
  try {
    if (!validId(req.params.policyId)) return fail(res, 400, "Invalid policy ID")
    const policy = await CompanyPolicy.findById(req.params.policyId)
    if (!policy) return fail(res, 404, "Policy not found")
    if (typeof req.body.active === "boolean") policy.active = req.body.active
    if (typeof req.body.mandatoryForOnboarding === "boolean") policy.mandatoryForOnboarding = req.body.mandatoryForOnboarding
    if (typeof req.body.description === "string") policy.description = req.body.description.trim().slice(0, 2000)
    policy.updatedBy = actorId(req.user)
    await policy.save()
    return res.json({ success: true, message: "Policy settings updated" })
  } catch (error) {
    console.error("Update policy error:", error.name)
    return fail(res, 400, "Unable to update company policy")
  }
}

exports.downloadPolicyAttachment = async (req, res) => {
  try {
    if (!validId(req.params.policyId)) return fail(res, 400, "Invalid policy ID")
    const versionNumber = Number.parseInt(req.params.version, 10)
    const policy = await CompanyPolicy.findById(req.params.policyId)
    if (!policy) return fail(res, 404, "Policy not found")
    const version = policy.versions.find((item) => item.version === versionNumber)
    if (!version?.attachmentKey) return fail(res, 404, "Policy attachment not found")
    const filePath = getOnboardingFilePath(version.attachmentKey)
    if (!filePath) return fail(res, 404, "Policy attachment is unavailable")
    const buffer = await fs.readFile(filePath)
    res.set({
      "Cache-Control": "private, no-store",
      "Content-Type": "application/pdf",
      "Content-Length": buffer.length,
      "Content-Disposition": `attachment; filename="${safeFilename(version.attachmentName)}"`
    })
    return res.send(buffer)
  } catch (error) {
    if (error.code === "ENOENT") return fail(res, 404, "Policy attachment is unavailable")
    console.error("Policy attachment download error:", error.name)
    return fail(res, 500, "Unable to download policy attachment")
  }
}

exports.acknowledgePolicy = async (req, res) => {
  if (req.user.role !== "Employee") return fail(res, 403, "Only an employee can acknowledge a policy")
  try {
    if (!validId(req.params.policyId) || req.body.confirm !== true) {
      return fail(res, 400, "Read the current policy and explicitly confirm acknowledgement")
    }
    const onboarding = await getOwnerOnboarding(req)
    if (!onboarding) return fail(res, 404, "No active onboarding record found")
    if (!onboarding.active) return fail(res, 409, "Policy acknowledgements are closed for this onboarding")
    const policy = await CompanyPolicy.findOne({ _id: req.params.policyId, active: true })
    if (!policy) return fail(res, 404, "Active policy not found")
    const requiredPolicy = onboarding.templateSnapshot.requiredPolicies.find((item) =>
      String(item.policy) === String(policy._id)
    )
    if (!requiredPolicy && !policy.mandatoryForOnboarding) {
      return fail(res, 403, "This policy is not assigned for onboarding acknowledgement")
    }
    const version = requiredPolicy?.version || policy.currentVersion
    if (!policy.versions.some((item) => item.version === version)) {
      return fail(res, 409, "The assigned policy version is unavailable")
    }
    const acknowledgement = await PolicyAcknowledgement.findOneAndUpdate(
      { policy: policy._id, employee: actorId(req.user), version, onboarding: onboarding._id },
      {
        $setOnInsert: {
          acknowledgedAt: new Date(),
          acknowledgementText: "I have read and acknowledge this policy version."
        }
      },
      { returnDocument: "after", upsert: true, runValidators: true }
    )
    addActivity(onboarding, req.user, "Policy Acknowledged", `Version ${version}`)
    await onboarding.save()
    return res.status(201).json({ success: true, acknowledgedAt: acknowledgement.acknowledgedAt, version })
  } catch (error) {
    if (error.code === 11000) return fail(res, 409, "This policy version has already been acknowledged")
    console.error("Policy acknowledgement error:", error.name)
    return fail(res, 500, "Unable to record policy acknowledgement")
  }
}

exports.getPolicyAcknowledgements = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can review acknowledgements")
  try {
    const acknowledgements = await PolicyAcknowledgement.find()
      .populate("employee", "name employeeId department")
      .populate("policy", "title currentVersion")
      .sort({ acknowledgedAt: -1 }).limit(500)
    return res.json({ success: true, acknowledgements })
  } catch (error) {
    console.error("Policy acknowledgement list error:", error.name)
    return fail(res, 500, "Unable to load policy acknowledgements")
  }
}

exports.getAssets = async (req, res) => {
  try {
    const filter = {}
    if (req.user.role === "Employee") filter.employee = actorId(req.user)
    else if (req.user.role === "Manager") return fail(res, 403, "Managers cannot access asset inventory")
    if (req.query.status) filter.status = req.query.status
    if (req.query.employeeId && isHrOrAdmin(req.user)) {
      if (!validId(String(req.query.employeeId))) return fail(res, 400, "Invalid employee filter")
      filter.employee = req.query.employeeId
    }
    const assets = await AssetAllocation.find(filter)
      .populate("employee", "name employeeId department designation")
      .populate("allocatedBy", "name employeeId")
      .sort({ updatedAt: -1 }).limit(500)
    return res.json({
      success: true,
      assets: assets.map((asset) => {
        const value = asset.toObject()
        if (req.user.role === "Employee") { delete value.exitReturn; delete value.vendor; delete value.purchaseDate; if (!value.onboarding) delete value.remarks }
        if (req.user.role === "Employee") value.history = value.history.filter((entry) => entry.employee?.toString() === String(actorId(req.user)))
        return value
      })
    })
  } catch (error) {
    console.error("Onboarding assets error:", error.name)
    return fail(res, 500, "Unable to load asset allocations")
  }
}

exports.createAssetAllocation = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can allocate onboarding assets")
  try {
    const { assetId, assetName, category, employeeId, onboardingId } = req.body
    const validationError = validateAssetAllocation(req.body)
    if (validationError) return fail(res, 400, validationError)
    if (!assetId || !assetName || !category || !validId(String(employeeId || "")) ||
        !validId(String(onboardingId || ""))) return fail(res, 400, "Complete the asset and employee details")
    const onboarding = await Onboarding.findOne({
      _id: onboardingId,
      employee: employeeId,
      active: true
    })
    if (!onboarding) return fail(res, 404, "Active employee onboarding record not found")
    const employee = await User.findOne({ _id: employeeId, role: "Employee", isDeleted: false }).select("_id")
    if (!employee) return fail(res, 404, "Employee not found")
    const normalizedId = String(assetId).trim().toUpperCase()
    let asset = await AssetAllocation.findOne({ assetId: normalizedId })
    if (asset && !["Returned","Available"].includes(asset.status)) return fail(res, 409, "This asset is already assigned or reserved")
    if (asset) {
      asset.history.push({
        employee: asset.employee,
        status: "Returned",
        actor: actorId(req.user),
        remarks: "Returned before reallocation"
      })
      asset.assetName = String(assetName).trim()
      asset.category = category
      asset.serialNumber = String(req.body.serialNumber || "").trim().slice(0, 100)
      asset.brand = String(req.body.brand || "").trim().slice(0, 100)
      asset.model = String(req.body.model || "").trim().slice(0, 100)
      asset.condition = req.body.condition || "Good"
      asset.employee = employee._id
      asset.onboarding = onboarding._id
      asset.allocatedBy = actorId(req.user)
      asset.status = "Requested"
      asset.active = true
      asset.allocationDate = null
      asset.acknowledgedAt = null
      asset.remarks = String(req.body.remarks || "").trim().slice(0, 1000)
      asset.requiredAcknowledgement = req.body.requiredAcknowledgement !== false
      asset.mandatory = req.body.mandatory !== false
      asset.history.push({ employee: employee._id, status: "Requested", actor: actorId(req.user) })
    } else {
      asset = new AssetAllocation({
        assetId: normalizedId,
        assetName: String(assetName).trim(),
        category,
        serialNumber: String(req.body.serialNumber || "").trim().slice(0, 100),
        brand: String(req.body.brand || "").trim().slice(0, 100),
        model: String(req.body.model || "").trim().slice(0, 100),
        condition: req.body.condition || "Good",
        employee: employee._id,
        onboarding: onboarding._id,
        allocatedBy: actorId(req.user),
        status: "Requested",
        remarks: String(req.body.remarks || "").trim().slice(0, 1000),
        requiredAcknowledgement: req.body.requiredAcknowledgement !== false,
        mandatory: req.body.mandatory !== false,
        history: [{ employee: employee._id, status: "Requested", actor: actorId(req.user) }]
      })
    }
    await asset.save()
    return res.status(201).json({ success: true, asset })
  } catch (error) {
    if (error.code === 11000) return fail(res, 409, "Asset ID is already in use")
    if (error.name === "ValidationError") return fail(res, 400, "Enter valid asset allocation details")
    console.error("Create asset allocation error:", error.name)
    return fail(res, 500, "Unable to create asset allocation")
  }
}

exports.changeAssetStatus = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can manage asset allocations")
  try {
    if (!validId(req.params.assetId)) return fail(res, 400, "Invalid asset allocation ID")
    const asset = await AssetAllocation.findById(req.params.assetId)
    if (!asset) return fail(res, 404, "Asset allocation not found")
    const { status, confirm, remarks = "" } = req.body
    const transitions = {
      Requested: ["Approved", "Returned"],
      Approved: ["Allocated", "Returned"],
      Allocated: ["Returned"],
      Acknowledged: ["Returned"],
      Returned: []
    }
    if (!transitions[asset.status]?.includes(status)) return fail(res, 409, "Invalid asset status transition")
    if (status === "Returned" && confirm !== true) return fail(res, 400, "Confirm asset return")
    if (status === "Allocated") {
      asset.allocationDate = new Date()
      asset.allocatedBy = actorId(req.user)
    }
    if (status === "Returned") asset.active = false
    asset.status = status
    asset.remarks = String(remarks).trim().slice(0, 1000)
    asset.history.push({ employee: asset.employee, status, actor: actorId(req.user), remarks: sanitizeAuditNote(remarks) })
    await asset.save()
    const onboarding = await Onboarding.findById(asset.onboarding)
    if (onboarding) {
      if (status === "Allocated") addActivity(onboarding, req.user, "Asset Allocated", status)
      if (status === "Returned") addActivity(onboarding, req.user, "Asset Returned", status)
      await onboarding.save()
    }
    return res.json({ success: true, asset })
  } catch (error) {
    console.error("Asset status error:", error.name)
    return fail(res, 400, "Unable to update asset status")
  }
}

exports.acknowledgeAsset = async (req, res) => {
  if (req.user.role !== "Employee" || req.body.confirm !== true) {
    return fail(res, 403, "Only the assigned employee can confirm receipt")
  }
  try {
    if (!validId(req.params.assetId)) return fail(res, 400, "Invalid asset allocation ID")
    const asset = await AssetAllocation.findOne({
      _id: req.params.assetId,
      employee: actorId(req.user),
      status: "Allocated",
      active: true
    })
    if (!asset) return fail(res, 404, "Allocated asset not found")
    asset.status = "Acknowledged"
    asset.acknowledgedAt = new Date()
    asset.history.push({ employee: actorId(req.user), status: "Acknowledged", actor: actorId(req.user) })
    await asset.save()
    const onboarding = await Onboarding.findById(asset.onboarding)
    if (onboarding) {
      addActivity(onboarding, req.user, "Asset Acknowledged", "Acknowledged")
      await onboarding.save()
    }
    return res.json({ success: true, message: "Asset receipt acknowledged" })
  } catch (error) {
    console.error("Asset acknowledgement error:", error.name)
    return fail(res, 400, "Unable to acknowledge asset")
  }
}

exports.getProbation = async (req, res) => {
  try {
    const filter = {}
    if (req.user.role === "Employee") filter.employee = actorId(req.user)
    else if (isHrOrAdmin(req.user)) {
      if (req.query.status) filter.status = req.query.status
      if (req.query.department) {
        const employeeIds = await User.find({ department: String(req.query.department).slice(0, 100) }).distinct("_id")
        filter.employee = { $in: employeeIds }
      }
    } else if (req.user.role === "Manager") {
      filter.reportingManager = actorId(req.user)
    } else return fail(res, 403, "Access denied")

    const records = await ProbationReview.find(filter)
      .populate("employee", "name employeeId department designation joiningDate")
      .populate("reportingManager", "name employeeId")
      .populate("hrReviewer", "name employeeId")
      .sort({ reviewDate: 1 }).limit(500)
    return res.json({ success: true, probation: records })
  } catch (error) {
    console.error("Probation list error:", error.name)
    return fail(res, 500, "Unable to load probation records")
  }
}

exports.submitProbationFeedback = async (req, res) => {
  try {
    if (!validId(req.params.id)) return fail(res, 400, "Invalid probation review ID")
    const review = await ProbationReview.findById(req.params.id)
    if (!review) return fail(res, 404, "Probation review not found")
    const manager = req.user.role === "Manager" && String(review.reportingManager) === String(actorId(req.user))
    const employee = req.user.role === "Employee" && String(review.employee) === String(actorId(req.user))
    if (!manager && !employee) return fail(res, 403, "Access denied")
    const field = manager ? "managerComments" : "employeeFeedback"
    const text = String(req.body.feedback || "").trim()
    if (text.length < 10 || text.length > 3000) return fail(res, 400, "Feedback must contain 10 to 3000 characters")
    review[field] = text
    if (manager) {
      review.history.push({ action: "Manager review submitted", actor: actorId(req.user), note: sanitizeAuditNote(text), reviewDate: review.reviewDate })
      if (["Under Probation", "Upcoming"].includes(review.status)) review.status = "Pending Review"
    } else {
      review.history.push({ action: "Employee probation feedback submitted", actor: actorId(req.user) })
    }
    await review.save()
    return res.json({ success: true, message: "Probation feedback saved" })
  } catch (error) {
    console.error("Probation feedback error:", error.name)
    return fail(res, 400, "Unable to save probation feedback")
  }
}

exports.decideProbation = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can make probation decisions")
  try {
    if (!validId(req.params.id) || req.body.confirm !== true) return fail(res, 400, "Confirm the probation decision")
    const review = await ProbationReview.findById(req.params.id)
    if (!review) return fail(res, 404, "Probation review not found")
    if (["Confirmed", "Extended"].includes(review.status) && review.status === "Confirmed") {
      return fail(res, 409, "Probation has already been confirmed")
    }
    if (req.body.action === "Confirm") {
      review.status = "Confirmed"
      review.confirmationApprovedBy = actorId(req.user)
      review.confirmationApprovedAt = new Date()
      review.history.push({ action: "Probation confirmed", actor: actorId(req.user), note: sanitizeAuditNote(req.body.note) })
    } else if (req.body.action === "Extend") {
      const days = Number(req.body.extensionDays)
      if (!Number.isInteger(days) || days < 1 || days > 365 ||
          String(req.body.note || "").trim().length < 8) {
        return fail(res, 400, "Provide an extension between 1 and 365 days and a documented reason")
      }
      const expected = calculateProbationEndDate(review.expectedCompletionDate, days)
      review.expectedCompletionDate = expected
      review.reviewDate = new Date(expected)
      review.reviewDate.setUTCDate(review.reviewDate.getUTCDate() - 7)
      review.durationDays += days
      review.extensionDays += days
      review.status = "Extended"
      review.confirmationApprovedBy = null
      review.confirmationApprovedAt = null
      review.history.push({ action: "Probation extended", actor: actorId(req.user), note: sanitizeAuditNote(req.body.note), reviewDate: review.reviewDate })
    } else return fail(res, 400, "Choose Confirm or Extend")
    await review.save()
    const onboarding = await Onboarding.findById(review.onboarding)
    if (onboarding) {
      addActivity(onboarding, req.user, `Probation ${req.body.action.toLowerCase()}`, review.status)
      await onboarding.save()
    }
    return res.json({ success: true, probation: review })
  } catch (error) {
    console.error("Probation decision error:", error.name)
    return fail(res, 400, "Unable to record probation decision")
  }
}

function formatEmployeeSnapshot(employee, onboarding) {
  return {
    name: employee.name,
    employeeId: employee.employeeId,
    email: employee.email,
    department: onboarding.department,
    designation: onboarding.designation,
    joiningDate: onboarding.joiningDate,
    employmentType: employee.employmentType,
    officeLocation: onboarding.officeLocation
  }
}

exports.getGeneratedDocuments = async (req, res) => {
  try {
    const id = req.params.id === "me" || (!req.params.id && req.user.role === "Employee")
      ? String((await getOwnerOnboarding(req))?._id || "")
      : req.params.id
    if (!id) return res.json({ success: true, documents: [] })
    const onboarding = await Onboarding.findById(id)
    if (!onboarding || !await canAccessOnboarding(onboarding, req.user)) return fail(res, 403, "Access denied")
    if (req.user.role === "Manager") return fail(res, 403, "Managers cannot access official employee documents")
    const documents = await OnboardingGeneratedDocument.find({ onboarding: onboarding._id })
      .populate("issuedBy", "name employeeId")
      .sort({ createdAt: -1 })
    return res.json({ success: true, documents })
  } catch (error) {
    console.error("Onboarding generated document list error:", error.name)
    return fail(res, 500, "Unable to load onboarding document history")
  }
}

exports.issueGeneratedDocument = async (req, res) => {
  if (!isHrOrAdmin(req.user)) return fail(res, 403, "Only HR or Admin can issue official onboarding documents")
  if (req.body.confirm !== true) return fail(res, 400, "Confirm the official document issue")
  const session = await mongoose.startSession()
  try {
    if (!validId(req.params.id)) return fail(res, 400, "Invalid onboarding ID")
    const onboarding = await Onboarding.findById(req.params.id)
      .populate("employee", "name employeeId email employmentType")
    if (!onboarding) return fail(res, 404, "Onboarding record not found")
    const allowedTypes = [
      "Joining Letter",
      "Employee Information Form",
      "Onboarding Completion Report",
      "Asset Acknowledgement",
      "Document Verification Summary",
      "Probation Confirmation Letter"
    ]
    const type = req.body.type
    if (!allowedTypes.includes(type)) return fail(res, 400, "Choose a valid onboarding document type")
    if (type === "Onboarding Completion Report" && onboarding.status !== "Completed") {
      return fail(res, 409, "A completion report is available only after onboarding is complete")
    }
    const probation = await ProbationReview.findOne({ onboarding: onboarding._id })
    if (type === "Probation Confirmation Letter" && probation?.status !== "Confirmed") {
      return fail(res, 409, "Probation must be confirmed by HR before issuing a confirmation letter")
    }
    const [documents, assets] = await Promise.all([
      EmployeeDocument.find({ onboarding: onboarding._id }).select("category status currentVersion expiryDate"),
      AssetAllocation.find({ onboarding: onboarding._id }).select("assetId assetName category status allocationDate acknowledgedAt")
    ])
    const snapshot = {
      company: "VividNex",
      employee: formatEmployeeSnapshot(onboarding.employee, onboarding),
      issuedAt: new Date(),
      status: onboarding.status,
      onboardingNumber: onboarding.onboardingNumber,
      documents: documents.map((document) => ({
        category: document.category,
        status: document.status,
        currentVersion: document.currentVersion,
        expiryDate: document.expiryDate
      })),
      assets: assets.map((asset) => ({
        assetId: asset.assetId,
        assetName: asset.assetName,
        category: asset.category,
        status: asset.status,
        allocationDate: asset.allocationDate,
        acknowledgedAt: asset.acknowledgedAt
      })),
      probation: probation ? {
        status: probation.status,
        expectedCompletionDate: probation.expectedCompletionDate,
        confirmedAt: probation.confirmationApprovedAt
      } : null,
      authorizedApprover: { name: req.user.name, role: req.user.role }
    }
    let generated
    await session.withTransaction(async () => {
      const version = await OnboardingGeneratedDocument.countDocuments({
        onboarding: onboarding._id,
        type
      }).session(session) + 1
      generated = new OnboardingGeneratedDocument({
        onboarding: onboarding._id,
        employee: onboarding.employee._id,
        type,
        referenceNumber: `VN-ONB-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
        version,
        issuedBy: actorId(req.user),
        issuedAt: new Date(),
        snapshot,
        authorized: true
      })
      await generated.save({ session })
    })
    addActivity(onboarding, req.user, "Official onboarding document approved", type)
    await onboarding.save()
    return res.status(201).json({ success: true, document: generated })
  } catch (error) {
    if (error.code === 11000) return fail(res, 409, "Document version was issued concurrently; refresh and try again")
    console.error("Onboarding document issue error:", error.name)
    return fail(res, 500, "Unable to issue onboarding document")
  } finally {
    await session.endSession()
  }
}

