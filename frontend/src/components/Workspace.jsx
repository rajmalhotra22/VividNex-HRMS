import { useState } from "react"
import { save } from "../services/workspace"
import api from "../services/api"

// Fields use [name, label, input type or choices, optional, initial value].
export function Form({
  path,
  fields = [],
  label,
  done,
  method = "post",
  confirm,
  extra = {},
  children,
}) {
  const [busy, set] = useState(false)
  async function submit(e) {
    e.preventDefault()
    if (busy || (confirm && !window.confirm(confirm))) return
    const form = e.currentTarget
    const values = new FormData(form)
    for (const [name, value] of Object.entries(extra)) values.set(name, value)
    set(true)
    const ok = await save(
      path,
      fields.some((f) => f[2] === "file") ? values : Object.fromEntries(values),
      done,
      method,
    )
    if (ok) form.reset()
    set(false)
  }
  return (
    <form className="row items-end" onSubmit={submit}>
      {fields.map(([key, name, type = "text", optional, value]) => {
        const props = { name: key, required: !optional, defaultValue: value }
        return (
          <label className="min-w-0" key={key}>
            {name}
            {Array.isArray(type) ? (
              <select {...props}>
                {type.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : type === "textarea" ? (
              <textarea {...props} />
            ) : (
              <input {...props} type={type} />
            )}
          </label>
        )
      })}
      {children}
      <button className="primary" aria-busy={busy} disabled={busy}>
        {busy ? "Saving…" : label}
      </button>
    </form>
  )
}
export function FileLink({ row, path }) {
  return row.file ? (
    <a className="underline" href={api.defaults.baseURL + path + "/" + row._id + "/file"}>
      Download {row.file}
    </a>
  ) : null
}
export function View({ title, error, children }) {
  return (
    <section className="workspace">
      <h1>{title}</h1>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        children || (
          <div role="status" className="panel space-y-3">
            <span>Loading {title}…</span>
            <div aria-hidden="true" className="motion-safe:animate-pulse space-y-3">
              {["w-2/3", "w-full", "w-1/2"].map((width) => (
                <div key={width} className={"h-4 rounded bg-slate-200 dark:bg-slate-700 " + width} />
              ))}
            </div>
          </div>
        )
      )}
    </section>
  )
}
export function History({ items }) {
  return (
    <details>
      <summary className="cursor-pointer">History ({items.length})</summary>
      {items.map((i, k) => (
        <p className="my-2 break-words" key={k}>
          {new Date(i.at || i.createdAt).toLocaleString()} · {i.author} {i.action || i.status}{" "}
          {i.note || i.remarks}
        </p>
      ))}
    </details>
  )
}
