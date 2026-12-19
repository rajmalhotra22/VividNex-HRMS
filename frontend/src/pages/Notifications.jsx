import { useState, useEffect } from "react"
import toast from "react-hot-toast"
import { save, useData } from "../services/workspace"

export default function Notifications() {
  const [page, turn] = useState(1)
  const [archived, archive] = useState(false)
  const [category, choose] = useState("")
  const { data, error, reload } = useData(
    `/notifications?page=${page}&archived=${archived}&category=${category}`,
  )
  useEffect(() => {
    window.addEventListener("inbox", reload)
    return () => window.removeEventListener("inbox", reload)
  }, [reload])
  if (!data) return <p>{error || "Loading inbox…"}</p>
  const { prefs, categories } = data
  const patch = (id, archive = false) => save("/notifications/" + id, { archive }, reload, "patch")
  const update = (values) => save("/notifications/preferences", { ...prefs, ...values }, reload, "put")
  async function browser() {
    if (
      !prefs.browser &&
      (!window.Notification || (await Notification.requestPermission()) !== "granted")
    )
      return toast.error("Browser permission required")
    update({ browser: !prefs.browser })
  }
  return (
    <section className="workspace">
      <div className="row">
        <h1>Inbox · {data.unread} unread</h1>
        <button onClick={() => patch("all")} disabled={!data.unread}>
          Mark all read
        </button>
        <button
          onClick={() => {
            archive(!archived)
            turn(1)
          }}
        >
          {archived ? "Back to inbox" : "Archive history"}
        </button>
        <select
          aria-label="Category"
          value={category}
          onChange={(e) => {
            choose(e.target.value)
            turn(1)
          }}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <details className="panel">
        <summary className="cursor-pointer">Delivery preferences</summary>
        <div className="row">
          <button onClick={browser}>{prefs.browser ? "Disable" : "Enable"} browser alerts</button>
          {data.smtp ? (
            <button
              aria-pressed={!!prefs.emailDelivery}
              onClick={() => update({ emailDelivery: !prefs.emailDelivery })}
            >
              Email inbox alerts · {prefs.emailDelivery ? "On" : "Off"}
            </button>
          ) : (
            <button onClick={() => update({ emailPreview: !prefs.emailPreview })}>
              Email simulation · {prefs.emailPreview ? "On" : "Off"}
            </button>
          )}
        </div>
        <p>
          {data.smtp
            ? "Opt in to receive category alerts at your account address."
            : "Mail previews stay in server memory."}{" "}
          Select the categories you want in your inbox.
        </p>
        <div className="row">
          {categories.map((c) => (
            <button
              aria-pressed={!prefs.muted.includes(c)}
              className={prefs.muted.includes(c) ? "" : "primary"}
              key={c}
              onClick={() =>
                update({
                  muted: prefs.muted.includes(c)
                    ? prefs.muted.filter((x) => x !== c)
                    : [...prefs.muted, c],
                })
              }
            >
              {c}
            </button>
          ))}
        </div>
      </details>
      {!data.items.length && <p>No notifications in this view.</p>}
      {data.items.map((n) => (
        <article className="panel" key={n._id}>
          <div className="row">
            <strong>
              {!n.readAt && "● "}
              {n.category}
            </strong>
            <time>{new Date(n.createdAt).toLocaleString()}</time>
          </div>
          <p>{n.message}</p>
          <div className="row">
            {!n.readAt && <button onClick={() => patch(n._id)}>Mark read</button>}
            {!archived ? (
              <button onClick={() => patch(n._id, true)}>Archive</button>
            ) : (
              <button
                onClick={() => save("/notifications/" + n._id, { restore: true }, reload, "patch")}
              >
                Restore to inbox
              </button>
            )}
          </div>
        </article>
      ))}
      <div className="row">
        <button disabled={page === 1} onClick={() => turn(page - 1)}>
          Previous
        </button>
        Page {page}
        <button disabled={page * 20 >= data.total} onClick={() => turn(page + 1)}>
          Next
        </button>
      </div>
    </section>
  )
}
