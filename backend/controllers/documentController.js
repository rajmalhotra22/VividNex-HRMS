const fs = require("node:fs/promises")
const path = require("node:path")
const mongoose = require("mongoose")
const Department = require("../models/Department")
const DocumentRequirement = require("../models/DocumentRequirement")
const DocumentRetentionPolicy = require("../models/DocumentRetentionPolicy")
const ManagedDocument = require("../models/ManagedDocument")
const User = require("../models/User")
const {
  DOCUMENT_CATEGORIES,
  SENSITIVE_CATEGORIES,
  buildDocumentAccessFilter,
  canReadDocument,
  canUploadDocument,
  validateDocumentMetadata,
  validateRetentionDays
} = require("../utils/documentRules")
const { getLibraryProvider, saveDocumentFiles } = require("../services/documentStorage")

const HR_ROLES = ["Admin", "HR"]
const MAX_ACCESS_HISTORY = 200

function fail(res, status, message) {
  return res.status(status).json({ success: false, message })
}

function isValidId(value) {
  return mongoose.isValidObjectId(value)
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function safeDocument(document, user) {
  const result = document.toObject ? document.toObject() : { ...document }
  delete result.__v
  for (const version of result.versions || []) delete version.storageKey
  result.isStarred = Boolean(user && (result.starredBy || []).some((id) => String(id._id || id) === String(user._id)))
  if (result.expiryDate && new Date(result.expiryDate) < new Date() &&
      !["Rejected", "Resubmission Required"].includes(result.verificationStatus)) {
    result.verificationStatus = "Expired"
  }
  delete result.starredBy
  delete result.sharedWith
  delete result.holdHistory
  if (!user || !HR_ROLES.includes(user.role)) delete result.legalHold
  delete result.accessHistory
  if (!user || !HR_ROLES.includes(user.role)) delete result.verificationHistory
  return result
}

async function loadAccessibleDocument(req, res, id) {
  if (!isValidId(id)) {
    fail(res, 400, "Invalid document identifier")
    return null
  }
  const document = await ManagedDocument.findById(id)
    .populate("employee", "name employeeId department designation")
    .populate("uploadedBy", "name employeeId role")
  if (!document || document.archivedAt && !HR_ROLES.includes(req.user.role)) {
    fail(res, 404, "Document not found")
    return null
  }
  if (!canReadDocument(req.user, document)) {
    fail(res, 403, "You are not authorized to access this document")
    return null
  }
  return document
}

function splitList(value) {
  if (Array.isArray(value)) return value
  if (typeof value !== "string" || !value.trim()) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return value.split(",").map((item) => item.trim()).filter(Boolean)
  }
}

function parsePage(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20))
  return { page, limit }
}

async function appendHistory(document, actor, action, version) {
  await ManagedDocument.updateOne(
    { _id: document._id },
    {
      $push: {
        accessHistory: {
          $each: [{ actor, action, version, accessedAt: new Date() }],
          $slice: -MAX_ACCESS_HISTORY
        }
      }
    }
  )
}

exports.getOptions = async (req, res) => {
  try {
    if (!["Admin", "HR", "Manager"].includes(req.user.role)) return fail(res, 403, "Access denied")
    const userFilter = {
      isActive: true,
      isDeleted: { $ne: true },
      accountActivated: true,
      role: { $in: ["Admin", "HR", "Manager", "Employee"] }
    }
    const departmentFilter = {}
    if (req.user.role === "Manager") {
      userFilter.department = req.user.department
      departmentFilter.name = req.user.department
    }
    const [employees, departments] = await Promise.all([
      User.find(userFilter).select("name employeeId department designation role").sort({ name: 1 }).limit(500).lean(),
      Department.find(departmentFilter).select("name").sort({ name: 1 }).lean()
    ])
    res.status(200).json({
      success: true,
      categories: DOCUMENT_CATEGORIES,
      employees,
      departments: departments.map((department) => department.name)
    })
  } catch (error) {
    console.error("Document options error:", error.name)
    fail(res, 500, "Unable to load document options")
  }
}

exports.listDocuments = async (req, res) => {
  try {
    const { page, limit } = parsePage(req.query)
    const now = new Date()
    const accessFilter = buildDocumentAccessFilter(req.user)
    const filter = { ...accessFilter }
    if (req.query.includeArchived === "true" && HR_ROLES.includes(req.user.role)) {
      filter.archivedAt = { $ne: null }
    } else {
      filter.archivedAt = null
    }
    if (req.query.category) {
      if (!DOCUMENT_CATEGORIES.includes(req.query.category)) return fail(res, 400, "Invalid document category")
      filter.category = req.query.category
    }
    if (req.query.folder) filter.folder = String(req.query.folder).trim().slice(0, 100)
    if (req.query.status) {
      const allowedStatuses = ["Not Required", "Pending Verification", "Verified", "Rejected", "Resubmission Required", "Expired"]
      if (!allowedStatuses.includes(req.query.status)) return fail(res, 400, "Invalid verification status")
      if (req.query.status === "Expired") filter.expiryDate = { $lt: now }
      else filter.verificationStatus = req.query.status
    }
    const search = String(req.query.search || "").trim().slice(0, 100)
    if (search) {
      const expression = new RegExp(escapeRegex(search), "i")
      filter.$and = [
        ...(filter.$or ? [{ $or: filter.$or }] : []),
        { $or: [{ title: expression }, { description: expression }, { tags: expression }, { folder: expression }] }
      ]
      delete filter.$or
    }
    const view = String(req.query.view || "")
    if (["held","retention"].includes(view)) {
      if(!HR_ROLES.includes(req.user.role))return fail(res,403,"HR access required")
      if(view==="held")filter.legalHold=true
      else filter.retentionUntil={$type:"date",$lte:now}
    }
    if (view === "starred") filter.starredBy = req.user._id
    if (view === "shared") {
      const sharedFilter = {
        $or: [
          { visibility: "Shared", sharedWith: req.user._id },
          { employee: null, visibility: "Department", department: req.user.department },
          { employee: null, visibility: "Company" }
        ]
      }
      filter.$and = [...(filter.$and || []), sharedFilter]
    }
    if (view === "pending") {
      if (!HR_ROLES.includes(req.user.role)) {
        filter.employee = req.user._id
      }
      filter.verificationStatus = "Pending Verification"
    }
    if (view === "expiring") {
      filter.expiryDate = { $gte: now, $lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) }
    }
    if (view === "expired") filter.expiryDate = { $lt: now }
    if (view === "recent") {
      filter.createdAt = { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) }
    }
    const [total, documents] = await Promise.all([
      ManagedDocument.countDocuments(filter),
      ManagedDocument.find(filter)
        .populate("employee", "name employeeId department designation")
        .populate("uploadedBy", "name employeeId role")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
    ])
    res.status(200).json({
      success: true,
      documents: documents.map((document) => safeDocument(document, req.user)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    })
  } catch (error) {
    console.error("Document list error:", error.name)
    fail(res, 500, "Unable to load documents")
  }
}

exports.getFolders = async (req, res) => {
  try {
    const filter = { ...buildDocumentAccessFilter(req.user), archivedAt: null }
    const folders = await ManagedDocument.distinct("folder", filter)
    res.status(200).json({ success: true, folders: folders.filter(Boolean).sort((a, b) => a.localeCompare(b)) })
  } catch (error) {
    console.error("Document folder error:", error.name)
    fail(res, 500, "Unable to load document folders")
  }
}

exports.getStorageOverview = async (req, res) => {
  try {
    const filter = { ...buildDocumentAccessFilter(req.user), archivedAt: null }
    const [result] = await ManagedDocument.aggregate([
      { $match: filter },
      { $project: { versions: 1, verificationStatus: 1, expiryDate: 1 } },
      {
        $project: {
          versionCount: { $size: "$versions" },
          totalBytes: { $sum: "$versions.size" },
          verificationStatus: 1,
          expiryDate: 1
        }
      },
      {
        $group: {
          _id: null,
          documentCount: { $sum: 1 },
          versionCount: { $sum: "$versionCount" },
          totalBytes: { $sum: "$totalBytes" },
          pendingVerification: {
            $sum: { $cond: [{ $eq: ["$verificationStatus", "Pending Verification"] }, 1, 0] }
          },
          expiringSoon: {
            $sum: {
              $cond: [
                { $and: [{ $ne: ["$expiryDate", null] }, { $lte: ["$expiryDate", new Date(Date.now() + 30 * 86400000)] }, { $gte: ["$expiryDate", new Date()] }] },
                1,
                0
              ]
            }
          }
        }
      }
    ])
    res.status(200).json({
      success: true,
      overview: result || { documentCount: 0, versionCount: 0, totalBytes: 0, pendingVerification: 0, expiringSoon: 0 }
    })
  } catch (error) {
    console.error("Document storage overview error:", error.name)
    fail(res, 500, "Unable to load document storage overview")
  }
}

exports.uploadDocuments = async (req, res) => {
  let savedFiles = []
  const createdDocuments = []
  try {
    const files = req.files || []
    if (!files.length) return fail(res, 400, "Select at least one document to upload")
    const category = String(req.body.category || "")
    const visibility = String(req.body.visibility || "Private")
    const uploadCheck = canUploadDocument(req.user, {
      category,
      visibility,
      employeeId: req.body.employeeId
    })
    if (!uploadCheck.valid) return fail(res, 403, uploadCheck.message)
    const metadata = validateDocumentMetadata({
      title: req.body.title || path.parse(files[0].originalname).name,
      folder: req.body.folder,
      description: req.body.description,
      tags: splitList(req.body.tags),
      expiryDate: req.body.expiryDate
    })
    if (metadata.error) return fail(res, 400, metadata.error)

    let employee = null
    if (req.body.employeeId) {
      if (!isValidId(req.body.employeeId)) return fail(res, 400, "Choose a valid employee")
      employee = await User.findOne({
        _id: req.body.employeeId,
        isActive: true,
        isDeleted: { $ne: true },
        accountActivated: true
      }).select("_id department")
      if (!employee) return fail(res, 404, "Active employee not found")
    } else if (req.user.role === "Employee") {
      employee = await User.findById(req.user._id).select("_id department")
    }
    if (req.user.role === "Employee" && String(employee?._id) !== String(req.user._id)) {
      return fail(res, 403, "Employees may upload documents only to their own profile")
    }
    if (req.user.role === "Manager") {
      const targetDepartment = employee?.department || String(req.body.department || "")
      if (targetDepartment !== req.user.department) return fail(res, 403, "Managers may only upload documents for their department")
      if (visibility !== "Department") return fail(res, 403, "Managers may upload department-visible documents only")
      if (SENSITIVE_CATEGORIES.has(category)) return fail(res, 403, "Managers cannot upload sensitive employment documents")
    }
    if (["Shared", "Company"].includes(visibility) && !HR_ROLES.includes(req.user.role)) {
      return fail(res, 403, "Only HR or Admin may share documents with selected users or the company")
    }
    if (visibility === "Department" && !employee && !String(req.body.department || "").trim()) {
      return fail(res, 400, "Select a department for this shared document")
    }
    if (employee && ["Department", "Company"].includes(visibility)) {
      return fail(res, 400, "Department and company documents cannot be assigned to an individual employee")
    }

    let department = employee?.department || String(req.body.department || "").trim()
    if (visibility === "Department") {
      if (!department || !await Department.exists({ name: department })) {
        return fail(res, 400, "Choose a department that exists in the company directory")
      }
    } else if (visibility !== "Company") {
      department = employee?.department || ""
    }

    let sharedWith = []
    if (visibility === "Shared") {
      const ids = [...new Set(splitList(req.body.sharedWith).map(String))]
      if (!ids.length || ids.some((id) => !isValidId(id))) return fail(res, 400, "Select at least one valid recipient")
      const recipients = await User.find({
        _id: { $in: ids },
        isActive: true,
        isDeleted: { $ne: true },
        accountActivated: true
      }).select("_id")
      if (recipients.length !== ids.length) return fail(res, 400, "One or more recipients are unavailable")
      sharedWith = recipients.map((recipient) => recipient._id)
    }

    const retentionPolicy = await DocumentRetentionPolicy.findOne({ category, active: true }).lean()
    const retentionUntil = retentionPolicy
      ? new Date(Date.now() + retentionPolicy.retentionDays * 86400000)
      : null
    savedFiles = await saveDocumentFiles(files)
    for (let index = 0; index < savedFiles.length; index += 1) {
      const saved = savedFiles[index]
      const file = files[index]
      const title = files.length === 1
        ? metadata.value.title
        : `${metadata.value.title} · ${path.parse(file.originalname).name}`.slice(0, 180)
      const document = await ManagedDocument.create({
        employee: employee?._id || null,
        uploadedBy: req.user._id,
        title,
        category,
        folder: metadata.value.folder,
        description: metadata.value.description,
        tags: metadata.value.tags,
        visibility,
        sharedWith,
        department,
        expiryDate: metadata.value.expiryDate,
        retentionUntil,
        verificationStatus: "Pending Verification",
        versions: [{
          version: 1,
          storageKey: saved.key,
          originalName: saved.originalName,
          mimeType: saved.mimeType,
          size: saved.size,
          uploadedBy: req.user._id
        }]
      })
      createdDocuments.push(document)
    }
    res.status(201).json({
      success: true,
      documents: createdDocuments.map((document) => safeDocument(document, req.user))
    })
  } catch (error) {
    await Promise.all(createdDocuments.map((document) => ManagedDocument.deleteOne({ _id: document._id })))
    try {
      const provider = getLibraryProvider()
      await Promise.all(savedFiles.map((file) => provider.remove(file.key)))
    } catch (cleanupError) {
      console.error("Document upload cleanup error:", cleanupError.name)
    }
    console.error("Document upload error:", error.name)
    fail(res, error.status || 500, error.status ? error.message : "Unable to upload documents")
  }
}

exports.getDocument = async (req, res) => {
  try {
    const document = await loadAccessibleDocument(req, res, req.params.id)
    if (!document) return
    res.status(200).json({ success: true, document: safeDocument(document, req.user) })
  } catch (error) {
    console.error("Document detail error:", error.name)
    fail(res, 500, "Unable to load document")
  }
}

exports.updateDocument = async (req, res) => {
  try {
    const document = await loadAccessibleDocument(req, res, req.params.id)
    if (!document) return
    const isHr = HR_ROLES.includes(req.user.role)
    if(document.archivedAt || document.legalHold)return fail(res,409,"This record is preserved and cannot be edited")
    const isPrivateOwner = document.visibility === "Private" &&
      String(document.employee?._id || document.employee || "") === String(req.user._id)
    if (!isHr && !isPrivateOwner) return fail(res, 403, "You cannot edit this document")
    const metadata = validateDocumentMetadata({
      title: req.body.title ?? document.title,
      folder: req.body.folder ?? document.folder,
      description: req.body.description ?? document.description,
      tags: req.body.tags ?? document.tags,
      expiryDate: req.body.expiryDate === undefined ? document.expiryDate : req.body.expiryDate
    })
    if (metadata.error) return fail(res, 400, metadata.error)
    Object.assign(document, metadata.value)
    if (!isHr && document.isModified() && document.verificationStatus === "Verified") {
      document.verificationStatus = "Pending Verification"
      document.verification = { reviewedBy: null, reviewedAt: null, remarks: "" }
    }
    if (isHr && req.body.visibility !== undefined) {
      if (!["Private", "Shared", "Department", "Company"].includes(req.body.visibility)) {
        return fail(res, 400, "Choose a valid document visibility")
      }
      if (SENSITIVE_CATEGORIES.has(document.category) && req.body.visibility !== "Private") {
        return fail(res, 400, "Sensitive employment documents must remain private")
      }
      if (document.employee && ["Department", "Company"].includes(req.body.visibility)) {
        return fail(res, 400, "Department and company documents cannot be assigned to an individual employee")
      }
      document.visibility = req.body.visibility
      if (req.body.visibility === "Shared") {
        const ids = [...new Set(splitList(req.body.sharedWith).map(String))]
        if (!ids.length || ids.some((id) => !isValidId(id))) return fail(res, 400, "Select valid document recipients")
        const users = await User.find({
          _id: { $in: ids },
          isActive: true,
          isDeleted: { $ne: true },
          accountActivated: true
        }).select("_id")
        if (users.length !== ids.length) return fail(res, 400, "One or more recipients are unavailable")
        document.sharedWith = users.map((user) => user._id)
      } else {
        document.sharedWith = []
      }
      if (req.body.visibility === "Department") {
        const department = String(req.body.department || document.department || "").trim()
        if (!await Department.exists({ name: department })) return fail(res, 400, "Choose an existing department")
        document.department = department
      } else if (req.body.visibility === "Company") {
        document.department = ""
      }
    }
    await document.save()
    res.status(200).json({ success: true, document: safeDocument(document, req.user) })
  } catch (error) {
    console.error("Document update error:", error.name)
    fail(res, 500, "Unable to update document")
  }
}

exports.addVersion = async (req, res) => {
  let saved
  try {
    const document = await loadAccessibleDocument(req, res, req.params.id)
    if (!document) return
    const owner = String(document.employee?._id || document.employee || "") === String(req.user._id)
    if (!HR_ROLES.includes(req.user.role) &&
        !(owner && document.visibility === "Private")) {
      return fail(res, 403, "You cannot replace this document")
    }
    if (document.archivedAt || document.legalHold) return fail(res, 409, "Preserved documents cannot receive new versions")
    if (!req.file) return fail(res, 400, "Choose a replacement document")
    const provider = getLibraryProvider()
    saved = await provider.save(req.file)
    document.currentVersion += 1
    document.versions.push({
      version: document.currentVersion,
      storageKey: saved.key,
      originalName: saved.originalName,
      mimeType: saved.mimeType,
      size: saved.size,
      uploadedBy: req.user._id
    })
    document.verificationStatus = "Pending Verification"
    document.verification = { reviewedBy: null, reviewedAt: null, remarks: "" }
    await document.save()
    res.status(201).json({ success: true, document: safeDocument(document, req.user) })
  } catch (error) {
    if (saved?.key) await getLibraryProvider().remove(saved.key)
    console.error("Document version error:", error.name)
    fail(res, error.status || 500, error.status ? error.message : "Unable to add document version")
  }
}

exports.verifyDocument = async (req, res) => {
  try {
    if (!HR_ROLES.includes(req.user.role)) return fail(res, 403, "Only HR or Admin may verify documents")
    const document = await ManagedDocument.findById(req.params.id)
    if (!document) return fail(res, 404, "Document not found")
    if(document.archivedAt || document.legalHold)return fail(res,409,"This record is preserved and cannot be verified")
    const status = req.body.status
    if (!["Verified", "Rejected", "Resubmission Required", "Not Required"].includes(status)) {
      return fail(res, 400, "Choose a supported verification decision")
    }
    const remarks = String(req.body.remarks || "").trim()
    if (["Rejected", "Resubmission Required"].includes(status) && remarks.length < 8) {
      return fail(res, 400, "Provide at least 8 characters explaining the requested correction")
    }
    document.verificationStatus = status
    document.verification = {
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
      remarks: remarks.slice(0, 1000)
    }
    document.verificationHistory.push({
      status,
      reviewedBy: req.user._id,
      remarks: remarks.slice(0, 1000),
      reviewedAt: document.verification.reviewedAt
    })
    if (document.verificationHistory.length > MAX_ACCESS_HISTORY) {
      document.verificationHistory.splice(0, document.verificationHistory.length - MAX_ACCESS_HISTORY)
    }
    await document.save()
    res.status(200).json({ success: true, document: safeDocument(document, req.user) })
  } catch (error) {
    console.error("Document verification error:", error.name)
    fail(res, 500, "Unable to verify document")
  }
}

exports.toggleStar = async (req, res) => {
  try {
    const document = await loadAccessibleDocument(req, res, req.params.id)
    if (!document) return
    const isStarred = document.starredBy.some((id) => String(id) === String(req.user._id))
    if (isStarred) document.starredBy.pull(req.user._id)
    else document.starredBy.addToSet(req.user._id)
    await document.save()
    res.status(200).json({ success: true, starred: !isStarred })
  } catch (error) {
    console.error("Document star error:", error.name)
    fail(res, 500, "Unable to update starred documents")
  }
}

exports.holdDocument = async (req,res) => {
  try {
    const {held,reference}=req.body
    if(!isValidId(req.params.id) || typeof held!=="boolean" || typeof reference!=="string" || reference.trim().length<3 || reference.trim().length>120)
      return fail(res,400,"Provide a 3–120 character review reference")
    const result=await ManagedDocument.updateOne(
      {_id:req.params.id,archivedAt:null,legalHold:held?{$ne:true}:true},
      {
        $set:{legalHold:held},
        $inc:{__v:1},
        $push:{
          holdHistory:{
            $each:[{actor:req.user._id,held,reference:reference.trim(),at:new Date()}],
            $slice:-MAX_ACCESS_HISTORY
          }
        }
      },
      {runValidators:true}
    )
    if(!result.modifiedCount)return fail(res,409,"Active document unavailable or hold already changed")
    res.sendStatus(204)
  } catch (error) {
    console.error("Document hold error:", error.name)
    return fail(res, 500, "Unable to change document hold")
  }
}

exports.archiveDocument = async (req, res) => {
  try {
    if (!HR_ROLES.includes(req.user.role)) return fail(res, 403, "Only HR or Admin may archive documents")
    if (req.body.confirm !== true) return fail(res, 400, "Confirm the document archival action")
    const document = await ManagedDocument.findById(req.params.id)
    if (!document) return fail(res, 404, "Document not found")
    if (document.archivedAt) return fail(res,409,"Already archived")
    if (document.legalHold) return fail(res, 409, "A document under legal hold cannot be archived")
    document.archivedAt = new Date()
    document.archivedBy = req.user._id
    await document.save()
    res.status(200).json({ success: true, message: "Document archived" })
  } catch (error) {
    console.error("Document archive error:", error.name)
    fail(res, 500, "Unable to archive document")
  }
}

exports.getRetentionPolicies = async (req, res) => {
  try {
    if (!HR_ROLES.includes(req.user.role)) return fail(res, 403, "Only HR or Admin may view retention policies")
    const policies = await DocumentRetentionPolicy.find().sort({ category: 1 }).lean()
    res.status(200).json({ success: true, categories: DOCUMENT_CATEGORIES, policies })
  } catch (error) {
    console.error("Document retention policy error:", error.name)
    fail(res, 500, "Unable to load retention policies")
  }
}

exports.updateRetentionPolicy = async (req, res) => {
  try {
    if (!HR_ROLES.includes(req.user.role)) return fail(res, 403, "Only HR or Admin may change retention policies")
    if (!DOCUMENT_CATEGORIES.includes(req.params.category)) return fail(res, 400, "Invalid document category")
    if (!validateRetentionDays(req.body.retentionDays)) return fail(res, 400, "Retention must be between 1 and 36500 days")
    const policy = await DocumentRetentionPolicy.findOneAndUpdate(
      { category: req.params.category },
      { $set: { retentionDays: Number(req.body.retentionDays), active: req.body.active !== false, updatedBy: req.user._id } },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
    res.status(200).json({ success: true, policy })
  } catch (error) {
    console.error("Document retention update error:", error.name)
    fail(res, 500, "Unable to update retention policy")
  }
}

exports.getDocumentRequirements = async (req, res) => {
  try {
    if (!HR_ROLES.includes(req.user.role)) return fail(res, 403, "Only HR or Admin may manage required documents")
    const requirements = await DocumentRequirement.find()
      .populate("updatedBy", "name employeeId")
      .sort({ category: 1, department: 1 })
      .lean()
    res.status(200).json({ success: true, categories: DOCUMENT_CATEGORIES, requirements })
  } catch (error) {
    console.error("Document requirements error:", error.name)
    fail(res, 500, "Unable to load required document policies")
  }
}

exports.saveDocumentRequirement = async (req, res) => {
  try {
    if (!HR_ROLES.includes(req.user.role)) return fail(res, 403, "Only HR or Admin may manage required documents")
    const category = req.params.category
    const department = String(req.body.department || "").trim()
    const dueWithinDays = Number(req.body.dueWithinDays)
    if (!DOCUMENT_CATEGORIES.includes(category)) return fail(res, 400, "Invalid required document category")
    if (department && !await Department.exists({ name: department })) return fail(res, 400, "Choose an existing department")
    if (!Number.isInteger(dueWithinDays) || dueWithinDays < 0 || dueWithinDays > 3650) {
      return fail(res, 400, "Due period must be between 0 and 3650 days")
    }
    const requirement = await DocumentRequirement.findOneAndUpdate(
      { category, department },
      {
        $set: {
          dueWithinDays,
          active: req.body.active !== false,
          updatedBy: req.user._id
        }
      },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )
    res.status(200).json({ success: true, requirement })
  } catch (error) {
    console.error("Document requirement save error:", error.name)
    fail(res, 500, "Unable to save required document policy")
  }
}

function documentRequirementStatus(requirement, documents, employee) {
  const matching = documents.filter((document) => document.category === requirement.category)
  const now = new Date()
  const valid = matching.find((document) =>
    document.verificationStatus === "Verified" &&
    (!document.expiryDate || new Date(document.expiryDate) >= now)
  )
  let status = "Missing"
  if (valid) status = "Verified"
  else if (matching.some((document) => document.verificationStatus === "Resubmission Required")) status = "Resubmission Required"
  else if (matching.some((document) => document.verificationStatus === "Pending Verification")) status = "Pending Verification"
  else if (matching.some((document) => document.verificationStatus === "Rejected")) status = "Rejected"
  else if (matching.some((document) => document.expiryDate && new Date(document.expiryDate) < now)) status = "Expired"
  const dueDate = employee.joiningDate
    ? new Date(new Date(employee.joiningDate).getTime() + requirement.dueWithinDays * 86400000)
    : null
  return {
    category: requirement.category,
    dueWithinDays: requirement.dueWithinDays,
    dueDate,
    status,
    overdue: status !== "Verified" && Boolean(dueDate && dueDate < now)
  }
}

exports.getMyDocumentRequirements = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("_id department joiningDate")
    if (!user) return fail(res, 404, "Employee account not found")
    const requirements = await DocumentRequirement.find({
      active: true,
      $or: [{ department: "" }, { department: user.department }]
    }).lean()
    const categories = [...new Set(requirements.map((requirement) => requirement.category))]
    const documents = categories.length
      ? await ManagedDocument.find({
        employee: user._id,
        category: { $in: categories },
        archivedAt: null
      }).select("category verificationStatus expiryDate").lean()
      : []
    const selected = new Map()
    for (const requirement of requirements) {
      const current = selected.get(requirement.category)
      if (!current || (requirement.department && !current.department)) {
        selected.set(requirement.category, requirement)
      }
    }
    const result = [...selected.values()]
      .map((requirement) => documentRequirementStatus(requirement, documents, user))
      .sort((a, b) => a.category.localeCompare(b.category))
    res.status(200).json({
      success: true,
      requirements: result,
      summary: {
        total: result.length,
        verified: result.filter((item) => item.status === "Verified").length,
        missing: result.filter((item) => item.status === "Missing").length,
        pending: result.filter((item) => item.status === "Pending Verification").length,
        rejected: result.filter((item) => ["Rejected", "Resubmission Required"].includes(item.status)).length,
        expired: result.filter((item) => item.status === "Expired").length
      }
    })
  } catch (error) {
    console.error("My document requirements error:", error.name)
    fail(res, 500, "Unable to load your required documents")
  }
}

exports.getDocumentRequirementCompliance = async (req, res) => {
  try {
    if (!["Admin", "HR", "Manager"].includes(req.user.role)) return fail(res, 403, "Access denied")
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20))
    const employeeFilter = {
      role: "Employee",
      isActive: true,
      isDeleted: { $ne: true },
      accountActivated: true
    }
    if (req.user.role === "Manager") {
      if (!req.user.department || req.user.department === "Unassigned") return fail(res, 403, "Department assignment required")
      employeeFilter.department = req.user.department
    } else if (req.query.department) {
      const department = String(req.query.department).trim().slice(0, 100)
      if (!await Department.exists({ name: department })) return fail(res, 400, "Choose an existing department")
      employeeFilter.department = department
    }
    if (req.query.search) {
      const expression = new RegExp(escapeRegex(String(req.query.search).trim().slice(0, 100)), "i")
      employeeFilter.$or = [{ name: expression }, { employeeId: expression }, { department: expression }]
    }
    const [total, employees] = await Promise.all([
      User.countDocuments(employeeFilter),
      User.find(employeeFilter)
        .select("name employeeId department joiningDate")
        .sort({ department: 1, name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
    ])
    const departmentNames = [...new Set(employees.map((employee) => employee.department).filter(Boolean))]
    const policies = departmentNames.length
      ? await DocumentRequirement.find({
        active: true,
        $or: [{ department: "" }, { department: { $in: departmentNames } }]
      }).lean()
      : await DocumentRequirement.find({ active: true, department: "" }).lean()
    const policyMap = new Map()
    for (const policy of policies) {
      const key = `${policy.category}:${policy.department || ""}`
      policyMap.set(key, policy)
    }
    const employeeIds = employees.map((employee) => employee._id)
    const categoriesInScope = [...new Set(policies.map((policy) => policy.category))]
    const docs = employeeIds.length && categoriesInScope.length
      ? await ManagedDocument.find({
        employee: { $in: employeeIds },
        category: { $in: categoriesInScope },
        archivedAt: null
      }).select("employee category verificationStatus expiryDate").lean()
      : []
    const rows = employees.map((employee) => {
      const applicable = new Map()
      for (const policy of policies) {
        if (policy.department && policy.department !== employee.department) continue
        const current = applicable.get(policy.category)
        if (!current || (policy.department && !current.department)) applicable.set(policy.category, policy)
      }
      const employeeDocs = docs.filter((document) => String(document.employee) === String(employee._id))
      const requirements = [...applicable.values()].map((policy) => documentRequirementStatus(policy, employeeDocs, employee))
      return {
        _id: employee._id,
        name: employee.name,
        employeeId: employee.employeeId,
        department: employee.department,
        totalRequired: requirements.length,
        verified: requirements.filter((item) => item.status === "Verified").length,
        missing: requirements.filter((item) => item.status === "Missing").length,
        pending: requirements.filter((item) => item.status === "Pending Verification").length,
        rejected: requirements.filter((item) => ["Rejected", "Resubmission Required"].includes(item.status)).length,
        expired: requirements.filter((item) => item.status === "Expired").length,
        ...(req.user.role === "Manager" ? {} : { requirements })
      }
    })
    res.status(200).json({
      success: true,
      employees: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    })
  } catch (error) {
    console.error("Document compliance report error:", error.name)
    fail(res, 500, "Unable to load required document compliance")
  }
}

exports.getDocumentHistory = async (req, res) => {
  try {
    if (!HR_ROLES.includes(req.user.role)) return fail(res, 403, "Only HR or Admin may view document access history")
    const document = await ManagedDocument.findById(req.params.id)
      .populate("versions.uploadedBy", "name employeeId")
      .populate("holdHistory.actor", "name employeeId")
      .populate("accessHistory.actor", "name employeeId role")
      .populate("verificationHistory.reviewedBy", "name employeeId role")
    if (!document) return fail(res, 404, "Document not found")
    const safeVersions = document.versions.map((version) => ({
      version: version.version,
      originalName: version.originalName,
      mimeType: version.mimeType,
      size: version.size,
      uploadedBy: version.uploadedBy,
      uploadedAt: version.uploadedAt
    }))
    res.status(200).json({
      success: true,
      document: safeDocument(document, req.user),
      versions: safeVersions,
      holdHistory:document.holdHistory,
      accessHistory: document.accessHistory,
      verificationHistory: document.verificationHistory
    })
  } catch (error) {
    console.error("Document access history error:", error.name)
    fail(res, 500, "Unable to load document history")
  }
}

async function sendDocumentContent(req, res, mode) {
  try {
    const document = await loadAccessibleDocument(req, res, req.params.id)
    if (!document) return
    const requestedVersion = Number.parseInt(req.query.version, 10) || document.currentVersion
    const version = document.versions.find((entry) => entry.version === requestedVersion)
    if (!version) return fail(res, 404, "Document version not found")
    if (mode === "preview" && !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(version.mimeType)) {
      return fail(res, 415, "This document type cannot be previewed; download it instead")
    }
    const provider = getLibraryProvider(version.storageKey)
    const filePath = provider.read ? version.storageKey : provider.resolve(version.storageKey)
    if (!filePath) return fail(res, 500, "Private document reference is invalid")
    const content = provider.read ? await provider.read(filePath) : await fs.readFile(filePath)
    await appendHistory(document, req.user._id, mode === "preview" ? "Previewed" : "Downloaded", version.version)
    const safeName = path.basename(version.originalName).replace(/[\r\n"]/g, "_")
    res.set({
      "Content-Type": version.mimeType,
      "Content-Length": String(content.length),
      "Content-Disposition": `${mode === "preview" ? "inline" : "attachment"}; filename="${safeName.replace(/[^ -~]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store"
    })
    res.status(200).send(content)
  } catch (error) {
    if (error.code === "ENOENT") return fail(res, 404, "Stored document content is unavailable")
    console.error(`Document ${mode} error:`, error.name)
    fail(res, 500, `Unable to ${mode} document`)
  }
}

exports.previewDocument = (req, res) => sendDocumentContent(req, res, "preview")
exports.downloadDocument = (req, res) => sendDocumentContent(req, res, "download")
