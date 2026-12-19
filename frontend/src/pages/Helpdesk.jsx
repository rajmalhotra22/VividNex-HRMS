import { useState } from "react"
import { View, Form, FileLink, History } from "../components/Workspace"
import { useData } from "../services/workspace"
const priority = ["priority", "Priority", ["Normal", "High", "Urgent"]]
function Actions({ row, done }) {
  const [action, choose] = useState(row.actions[0])
  if (!row.actions.length) return null
  const fields =
    action === "Assign"
      ? [["agent", "HR or admin employee ID"]]
      : action === "Rate"
        ? [["rating", "Satisfaction", ["5", "4", "3", "2", "1"]]]
        : [
            [
              "note",
              action === "Private note" ? "HR only" : "Public reply",
              "textarea",
              !["Comment", "Resolve", "Reopen", "Private note", "Escalate"].includes(action),
            ],
          ]
  return (
    <div className="row">
      <select aria-label="Ticket action" value={action} onChange={(e) => choose(e.target.value)}>
        {row.actions.map((a) => (
          <option key={a}>{a}</option>
        ))}
      </select>
      <Form
        key={action}
        label={action}
        fields={fields}
        extra={{ action }}
        path={"/helpdesk/" + row._id}
        done={done}
      />
    </div>
  )
}
export default function Helpdesk({ user }) {
  const [filters, setFilters] = useState({ page: 1 })
  const { data, error, reload } = useData("/helpdesk?" + new URLSearchParams(filters))
  function turn(page) {
    setFilters({ ...filters, page })
  }
  const [query, search] = useState("")
  const matches = (s) => s.toLowerCase().includes(query.toLowerCase())
  return (
    <View title="HR helpdesk" error={error}>
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault()
          const values = Object.fromEntries(new FormData(event.currentTarget))
          values.q = values.q.trim()
          search(values.q)
          setFilters({ ...values, page: 1 })
        }}
      >
        <input
          name="q"
          maxLength={80}
          type="search"
          aria-label="Search tickets and FAQs"
          placeholder="Search tickets and FAQs"
          className="w-full sm:w-72"
        />
        <select name="status" aria-label="Filter by status">
          <option value="">All statuses</option>
          {["Open", "Assigned", "In Progress", "Waiting", "Resolved", "Closed", "Reopened"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <select name="priority" aria-label="Filter by priority">
          <option value="">All priorities</option>
          {priority[2].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <button className="primary">Search</button>
      </form>
      {data && (
        <>
          <div className="panel">
            <h2>New ticket</h2>
            <Form
              path="/helpdesk"
              done={reload}
              label="Submit ticket"
              fields={[
                ["category", "Topic", ["HR", "IT", "Payroll", "Confidential", "Other"]],
                priority,
                ["description", "Describe your issue", "textarea"],
                ["file", "Private attachment", "file", true],
              ]}
            />
          </div>
          <details className="panel">
            <summary>Knowledge base and service levels</summary>
            {data.levels.map((l) => (
              <p key={l.priority}>
                {l.priority} · {l.hours} hours
              </p>
            ))}
            {["Admin", "HR"].includes(user.role) && (
              <>
                <Form
                  path="/helpdesk/sla"
                  done={reload}
                  fields={[priority, ["hours", "Hours for new tickets", "number"]]}
                  label="Save SLA"
                />
                <Form
                  path="/helpdesk/articles"
                  done={reload}
                  fields={[
                    ["title", "FAQ or policy"],
                    ["body", "Answer", "textarea"],
                  ]}
                  label="Publish to everyone"
                />
              </>
            )}
            {data.articles
              .filter((a) => matches(a.title + a.body))
              .map((a) => (
                <article key={a._id}>
                  <h2>{a.title}</h2>
                  <p>{a.body}</p>
                  {["HR", "Admin"].includes(user.role) && (
                    <Form
                      path={"/helpdesk/articles/" + a._id + "/archive"}
                      label="Archive article"
                      confirm="Remove this article from the knowledge base?"
                      done={reload}
                    />
                  )}
                </article>
              ))}
          </details>
          <div className="row">
            {data.total} matching tickets · {data.overdue} overdue · Average resolution{" "}
            {data.hours ? data.hours + " h" : "—"}
          </div>
          {data.items.map((r) => (
            <article className="panel" key={r._id}>
              <h2>
                {r.code} · {r.category} · {r.priority} · {r.status} {r.rating && r.rating + "/5"}
              </h2>
              <p>
                {r.agentCode || "Unassigned"} {r.due && " · Due " + new Date(r.due).toLocaleString()}{" "}
                {r.overdue && " · Overdue"}
              </p>
              <p className="break-words">{r.description}</p>
              <FileLink row={r} path="/helpdesk" />
              <History items={r.history} />
              <Actions key={r.__v} row={r} done={reload} />
            </article>
          ))}
          <div className="row">
            <button disabled={data.page === 1} onClick={() => turn(data.page - 1)}>
              Previous
            </button>
            Page {data.page} of {Math.max(1, data.pages)}
            <button disabled={data.page >= data.pages} onClick={() => turn(data.page + 1)}>
              Next
            </button>
          </div>
        </>
      )}
    </View>
  )
}
