import { Bell } from "lucide-react"
import { useEffect, useState, useRef } from "react"
import api from "../../services/api"

export default function NotificationBell({ navigate }) {
  const [open, toggle] = useState(false)
  const [inbox, set] = useState(null)
  const previous = useRef()
  useEffect(() => {
    let request
    async function refresh() {
      request?.abort()
      request = new AbortController()
      try {
        const { data } = await api.get("/notifications", { signal: request.signal })
        const latest = data.items[0]
        set(data)
        window.dispatchEvent(new Event("inbox"))
        if (
          latest &&
          !latest.readAt &&
          previous.current !== undefined &&
          previous.current !== latest._id &&
          data.prefs.browser &&
          window.Notification?.permission === "granted"
        ) {
          new Notification("VividNex HRMS", { body: "You have a new notification", tag: latest._id })
        }
        previous.current = latest?._id || null
      } catch (error) {
        if (error.response?.status === 401) set(null)
      }
    }
    const stream = new EventSource(api.defaults.baseURL + "/notifications/stream", {
      withCredentials: true,
    })
    stream.onmessage = refresh
    const timer = setInterval(refresh, 60000)
    refresh()
    return () => {
      request?.abort()
      stream.close()
      clearInterval(timer)
    }
  }, [])
  return (
    <div className="relative" onKeyDown={(e) => e.key === "Escape" && toggle(false)}>
      <button
        aria-label={`Notifications, ${inbox?.unread || 0} unread`}
        aria-expanded={open}
        onClick={() => toggle(!open)}
        className="p-2"
      >
        <Bell size={22} />
        {!!inbox?.unread && (
          <span className="absolute -top-1 right-0 rounded-full bg-blue-600 px-1.5 text-xs text-white">
            {inbox.unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute -right-14 top-12 w-80 max-w-[88vw] rounded-xl bg-white p-4 text-sm shadow-xl dark:bg-slate-800">
          <strong>Recent notifications</strong>
          {inbox?.items.slice(0, 4).map((item) => (
            <p className="border-b border-slate-300/30 py-3" key={item._id}>
              {item.message}
            </p>
          ))}
          {!inbox?.items.length && (
            <p className="py-2">{inbox ? "Your inbox is clear" : "Connecting…"}</p>
          )}
          <button
            className="mt-2 text-blue-600 dark:text-blue-300"
            onClick={() => {
              toggle(false)
              navigate("Notifications")
            }}
          >
            Open inbox and preferences →
          </button>
        </div>
      )}
    </div>
  )
}
