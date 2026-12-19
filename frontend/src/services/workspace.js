import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import api from "./api"

export function useData(path) {
  const [result, set] = useState({})
  const [version, refresh] = useState(0)
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    api
      .get(path, { signal: controller.signal })
      .then(({ data }) => set({ data, path }))
      .catch((error) => {
        if (!controller.signal.aborted)
          set({ path, error: error.response?.data?.message || "Unable to load this view" })
      })
    return () => controller.abort()
  }, [path, version])
  return { ...(path === result.path ? result : {}), reload: () => refresh((x) => x + 1) }
}

export async function save(path, values, done, method = "post") {
  try {
    const response = await api[method](path, values)
    done?.(response.data)
    return true
  } catch (error) {
    toast.error(error.response?.data?.message || "Could not save your changes")
    return false
  }
}
