import api from "./api"

const root = "/offboarding"

export async function getOffboardingDashboard() {
  const { data } = await api.get(`${root}/dashboard`)
  return data
}

export async function getOffboardingRecords(params = {}) {
  const { data } = await api.get(root, { params })
  return data
}

export async function getMyOffboarding() {
  const { data } = await api.get(`${root}/me`)
  return data
}

export async function getOffboardingOptions() {
  const { data } = await api.get(`${root}/options`)
  return data
}

export async function getOffboardingConfiguration() {
  const { data } = await api.get(`${root}/configuration`)
  return data
}

export async function saveOffboardingConfiguration(configuration) {
  const { data } = await api.put(`${root}/configuration`, configuration)
  return data
}

export async function getOffboardingRecord(id) {
  const { data } = await api.get(`${root}/${id}`)
  return data
}

export async function getOffboardingDetails(id) {
  const endpoints = [
    ["clearance", `${root}/${id}/clearances`],
    ["handover", `${root}/${id}/handover`],
    ["handoverOptions", `${root}/${id}/handover/options`],
    ["assets", `${root}/${id}/assets`],
    ["interview", `${root}/${id}/interview`],
    ["settlement", `${root}/${id}/settlement`],
    ["documents", `${root}/${id}/documents`],
    ["progress", `${root}/${id}/notice-progress`]
  ]
  const results = await Promise.all(endpoints.map(async ([key, path]) => {
    try {
      const { data } = await api.get(path)
      return [key, data]
    } catch (error) {
      if (["settlement", "assets", "interview", "documents"].includes(key) &&
          error.response?.status === 403) return [key, { success: false, unavailable: true }]
      throw error
    }
  }))
  return Object.fromEntries(results)
}

export async function createOffboarding(payload) {
  const { data } = await api.post(root, payload)
  return data
}

export async function performOffboardingAction(id, action, payload = {}) {
  const { data } = await api.post(`${root}/${id}/${action}`, payload)
  return data
}

export async function updateOffboardingRecord(id, payload) {
  const { data } = await api.patch(`${root}/${id}`, payload)
  return data
}

export async function updateClearance(id, itemId, payload) {
  const { data } = await api.patch(`${root}/${id}/clearances/${itemId}`, payload)
  return data
}

export async function uploadOffboardingFile(id, formData) {
  const { data } = await api.post(`${root}/${id}/files`, formData)
  return data
}

export async function downloadOffboardingFile(fileId) {
  const { data } = await api.get(`${root}/files/${fileId}`, { responseType: "blob" })
  return data
}
