import api from "./api"

export async function listDocuments(params = {}) {
  return api.get("/documents", { params })
}

export async function getDocumentOptions() {
  return api.get("/documents/options")
}

export async function getDocumentOverview() {
  return api.get("/documents/overview")
}

export async function getDocumentFolders() {
  return api.get("/documents/folders")
}

export async function uploadDocuments(formData) {
  return api.post("/documents", formData)
}

export async function updateDocument(id, payload) {
  return api.put(`/documents/${id}`, payload)
}

export async function addDocumentVersion(id, file) {
  const formData = new FormData()
  formData.append("file", file)
  return api.post(`/documents/${id}/versions`, formData)
}

export async function getDocumentContent(id, mode, version) {
  return api.get(`/documents/${id}/${mode}`, {
    params: version ? { version } : {},
    responseType: "blob"
  })
}

export async function toggleDocumentStar(id) {
  return api.patch(`/documents/${id}/star`)
}

export async function verifyDocument(id, payload) {
  return api.patch(`/documents/${id}/verify`, payload)
}

export async function archiveDocument(id) {
  return api.patch(`/documents/${id}/archive`, { confirm: true })
}

export async function getDocumentHistory(id) {
  return api.get(`/documents/${id}/history`)
}

export async function getRetentionPolicies() {
  return api.get("/documents/retention")
}

export async function getDocumentRequirements() {
  return api.get("/documents/requirements")
}

export async function getMyDocumentRequirements() {
  return api.get("/documents/requirements/me")
}

export async function getDocumentRequirementCompliance(params = {}) {
  return api.get("/documents/requirements/compliance", { params })
}

export async function saveDocumentRequirement(category, payload) {
  return api.put(`/documents/requirements/${encodeURIComponent(category)}`, payload)
}

export async function saveRetentionPolicy(category, payload) {
  return api.put(`/documents/retention/${encodeURIComponent(category)}`, payload)
}

export function changeHold(id,held,reference) {
  return api.patch(`/documents/${id}/hold`,{held,reference})
}
