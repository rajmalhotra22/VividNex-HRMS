import { useState, useSyncExternalStore } from "react"
import { install, installState, subscribe } from "../services/install"
import { useData, save } from "../services/workspace"
import toast from "react-hot-toast"
export default function InstallSettings({ admin, cardClass }) {
  const [busy, setBusy] = useState(false)
  const { data: personal, error: personalError } = useData("/integrations/personal")
  const [signature, show] = useState("")
  const state = useSyncExternalStore(subscribe, installState)
  const { data, error } = useData(admin ? "/integrations" : null)
  return (
    <details className={cardClass}>
      <summary>Install and integrations</summary>
      <p className="my-3">
        VividNex is a browser app. Reconnect to access records or submit changes. Only the offline
        message is saved in the service worker cache.
      </p>
      {state === "ready" ? (
        <button
          className="px-4 py-2 bg-blue-600 rounded-xl text-white"
          onClick={() => install().catch(() => toast.error("Use the browser install menu"))}
        >
          Install VividNex
        </button>
      ) : (
        <p>
          {state === "installed"
            ? "Running in standalone mode."
            : "If available, use Install app in your browser menu or Share → Add to Home Screen on iOS."}
        </p>
      )}
      <p className="my-3">
        Calendar offers an ICS download for manual import into Google Calendar or Outlook.
      </p>
      {personalError && <p role="alert">{personalError}</p>}
      {personal?.locker && (
        <button
          type="button"
          className="underline"
          onClick={() => {
            if (
              window.confirm(
                "Open DigiLocker to view your issued document names and issuers? No files will be imported.",
              )
            )
              save("/integrations/locker/start", { confirm: true }, ({ url }) =>
                window.location.assign(url),
              )
          }}
        >
          Review my DigiLocker documents
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {admin && data && (
        <>
          <h3 className="font-bold">Provider status</h3>
          {data.signature && (
            <form
              className="workspace"
              onSubmit={async (e) => {
                e.preventDefault()
                const envelope = new FormData(e.currentTarget).get("envelope")
                show("")
                setBusy(true)
                await save("/integrations/signature", { envelope }, (result) => show(result.status))
                setBusy(false)
              }}
            >
              <label>
                DocuSign envelope ID
                <input name="envelope" required onChange={() => show("")} disabled={busy} />
              </label>
              <button disabled={busy}>Check signature status</button>
              <p role="status">{signature}</p>
            </form>
          )}
          <p>Email · {data.email}</p>
          {data.available?.length > 0 &&
            (data.holidays.length ? (
              <form
                className="workspace my-3"
                onSubmit={async (event) => {
                  event.preventDefault()
                  const form = new FormData(event.currentTarget)
                  const row = data.holidays.find((item) => item._id === form.get("holiday"))
                  const destination = form.get("destination")
                  if (
                    !row ||
                    busy ||
                    !window.confirm(
                      "Publish " +
                        row.title +
                        " on " +
                        row.date +
                        " to " +
                        destination +
                        "? This sends the title and date outside VividNex.",
                    )
                  )
                    return
                  setBusy(true)
                  await save(
                    "/integrations/holidays",
                    { holiday: row._id, title: row.title, date: row.date, destination, confirm: true },
                    () => toast.success("Provider accepted holiday"),
                  )
                  setBusy(false)
                }}
              >
                <p>One-time publication · next 100 company holidays. Later changes do not sync.</p>
                <label>
                  Company holiday
                  <select name="holiday">
                    {data.holidays.map((h) => (
                      <option key={h._id} value={h._id}>
                        {h.date} · {h.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Destination
                  <select name="destination">
                    {data.available.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
                <button disabled={busy}>Review publication</button>
              </form>
            ) : (
              <p>No upcoming company holidays.</p>
            ))}
          {data.providers.map((p) => (
            <p key={p.name}>
              {p.name} · {p.status}
            </p>
          ))}
        </>
      )}
    </details>
  )
}
