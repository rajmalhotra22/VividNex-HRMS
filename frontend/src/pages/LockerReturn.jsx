import { useEffect, useState, useRef } from "react"
import { Link } from "react-router-dom"
import api from "../services/api"
export default function LockerReturn() {
  const [items, show] = useState(null)
  const [failed, fail] = useState(false)
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    const params = new URLSearchParams(window.location.search)
    if (!params.has("code") || !params.has("state")) {
      fail(true)
      return
    }
    window.history.replaceState(null, "", "/locker-return")
    api
      .post("/integrations/locker/finish", { code: params.get("code"), state: params.get("state") })
      .then(({ data }) => show(data.items))
      .catch(() => fail(true))
  }, [])
  return (
    <main className="workspace mx-auto max-w-2xl p-6">
      <h1>VividNex · DigiLocker documents</h1>
      <p>Only document titles and issuers are shown. Nothing is imported into your HR file.</p>
      {failed ? (
        <p role="alert">Authorization failed or expired. Return to Settings to retry.</p>
      ) : items ? (
        items.length ? (
          <ul>
            {items.map((item, i) => (
              <li key={i}>
                {item.name} · {item.issuer}
              </li>
            ))}
          </ul>
        ) : (
          <p>No issued documents available.</p>
        )
      ) : (
        <p role="status">Loading issued documents…</p>
      )}
      <Link className="underline" to="/dashboard" replace>
        Back to dashboard
      </Link>
    </main>
  )
}
