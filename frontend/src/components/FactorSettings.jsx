import { useState } from "react"
import { useData, save } from "../services/workspace"
export default function FactorSettings({ cardClass }) {
  const { data, error, reload } = useData("/auth/factor")
  const [secret, show] = useState("")
  const [recovery, backup] = useState("")
  const [busy, wait] = useState(false)
  if (error) return <p role="alert">{error}</p>
  if (!data?.available && !data?.enabled) return null
  const action = data.enabled ? "Disable" : secret ? "Enable" : "Start"
  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const values = Object.fromEntries(new FormData(form))
    if (
      busy ||
      (action === "Disable" && !confirm("Disable authenticator verification for this account?"))
    )
      return
    wait(true)
    const ok = await save("/auth/factor", { action, ...values }, (result) => {
      show(result.secret || "")
      backup(result.recovery || "")
      if (!result.secret) reload()
    })
    if (ok) form.reset()
    wait(false)
  }
  return (
    <details
      className={cardClass}
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          show("")
          backup("")
          e.currentTarget.querySelector("form")?.reset()
        }
      }}
    >
      <summary>Authenticator verification · {data.enabled ? "On" : "Off"}</summary>
      <p className="my-3">
        Use a time-based authenticator app. Codes have six digits and change every 30 seconds. Keep the
        setup key and recovery code private.
      </p>
      {secret && (
        <p>
          Enter this key in your app for VividNex within ten minutes.{" "}
          <code className="block break-all">{secret}</code>
        </p>
      )}
      {recovery && (
        <div role="status">
          Save these one-use codes separately from your device. You need one to sign in and a second to
          disable a lost authenticator. They disappear when you close this panel.
          {recovery.map((code) => (
            <code key={code} className="block break-all">
              {code}
            </code>
          ))}
        </div>
      )}
      {data.enabled && data.recoveryCount < 2 && (
        <p>
          Fewer than two recovery codes remain. Re-enroll with your current authenticator while you still
          have access.
        </p>
      )}
      <form className="workspace row mt-4" onSubmit={submit}>
        <label>
          Current password
          <input type="password" name="password" autoComplete="current-password" required />
        </label>
        {action !== "Start" && (
          <label>
            Fresh authenticator {data.enabled ? "or recovery " : ""}code
            <input name="code" autoComplete="one-time-code" maxLength={32} required />
          </label>
        )}
        <button className="primary" disabled={busy}>
          {action} verification
        </button>
      </form>
    </details>
  )
}
