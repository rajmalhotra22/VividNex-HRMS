import { useState } from "react"
import { Form, History, View } from "../components/Workspace"
import { useData } from "../services/workspace"
export default function Workflows() {
  const [page, setPage] = useState(1)
  const [status, filter] = useState("")
  const { data, error, reload } = useData("/workflows?page=" + page + "&status=" + status)
  return (
    <View title="HR review queue" error={error}>
      {data && (
        <>
          <p>
            Rule-based suggestions. Confirmation only processes the displayed inbox reminder or records a
            review. Source records stay unchanged. Skipped means no inbox reminder was created.
          </p>
          <label>
            Queue status
            <select
              value={status}
              onChange={(event) => {
                filter(event.target.value)
                setPage(1)
              }}
            >
              <option value="">All decisions</option>
              {data.states.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <Form
            path="/workflows"
            done={() => {
              setPage(1)
              filter("Pending")
              reload()
            }}
            label="Scan recent records"
          />
          <div className="row">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            Page {page}
            <button disabled={!data.more} onClick={() => setPage(page + 1)}>
              Next
            </button>
          </div>
          {!data.items.length && <p>No suggestions queued.</p>}
          {data.items.map((r) => (
            <article key={r._id} className="panel">
              <h2>
                {r.category} · {r.status}
              </h2>
              <p>{r.summary}</p>
              {r.message && (
                <p>
                  Inbox reminder to {r.recipient} · {r.message}
                </p>
              )}
              <History items={r.history} />
              {r.recoverable && (
                <Form
                  label="Check interrupted delivery"
                  path={"/workflows/" + r._id}
                  extra={{ action: "Recover" }}
                  done={reload}
                />
              )}
              {["Pending", "Failed"].includes(r.status) && (
                <div className="row">
                  {["Confirm", "Cancel"].map((action) => (
                    <Form
                      key={action}
                      label={action === "Confirm" && r.status === "Failed" ? "Retry" : action}
                      path={"/workflows/" + r._id}
                      confirm={action + " this action?"}
                      done={reload}
                      extra={{ action }}
                    />
                  ))}
                </div>
              )}
            </article>
          ))}
        </>
      )}
    </View>
  )
}
