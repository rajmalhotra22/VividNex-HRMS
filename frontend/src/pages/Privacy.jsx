import { useState } from "react"
import { View, Form } from "../components/Workspace"
import { useData } from "../services/workspace"
export default function Privacy({ user, navigate }) {
  const [page, turn] = useState(1)
  const [requestPage, turnRequests] = useState(1)
  const [module, search] = useState("")
  const { data, error, reload } = useData(
    "/privacy?requestPage=" + requestPage + "&page=" + page + "&module=" + encodeURIComponent(module),
  )
  return (
    <View title="Privacy and activity" error={error}>
      {data && (
        <>
          <div className="panel">
            <h2>Request HR review</h2>
            <p>
              Describe the record or consent. Keep bank details, passwords and identity numbers out of
              your request. Review does not automatically change records.
            </p>
            <Form
              path="/privacy"
              fields={[
                ["kind", "Request", ["Access", "Correction", "Archive", "Withdraw consent"]],
                ["details", "Description", "textarea"],
              ]}
              label="Send for review"
              done={reload}
            />
            <div className="row">
              {["Settings", "Notifications", "Engagement"].map((n) => (
                <button key={n} onClick={() => navigate(n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          {!data.requests.length && <p>No privacy requests on this page.</p>}
          {data.requests.map((r) => (
            <article className="panel" key={r._id}>
              <h2>
                {r.kind} · {r.employeeId} · {r.status}
              </h2>
              <p>{r.details}</p>
              <p>{r.decision}</p>
              {["Admin", "HR"].includes(user.role) &&
                user._id !== r.employee &&
                r.status === "Requested" && (
                  <Form
                    fields={[["decision", "Response"]]}
                    label="Record review"
                    path={"/privacy/" + r._id}
                    done={reload}
                  />
                )}
            </article>
          ))}
          {(requestPage > 1 || data.moreRequests) && (
            <nav aria-label="Privacy request pages" className="row">
              <button disabled={requestPage === 1} onClick={() => turnRequests(requestPage - 1)}>
                Previous requests
              </button>
              Page {requestPage}
              <button disabled={!data.moreRequests} onClick={() => turnRequests(requestPage + 1)}>
                Next requests
              </button>
            </nav>
          )}
          <div className="panel overflow-auto" tabIndex={0} role="region" aria-label="Activity records">
            <h2>{user.role === "Admin" ? "Workspace" : "My"} activity</h2>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault()
                search(e.target.module.value.trim())
                turn(1)
              }}
            >
              <input
                aria-label="Module"
                name="module"
                defaultValue={module}
                placeholder="API module, e.g. documents"
              />
              <button>Search</button>
            </form>
            {!data.logs.length && <p role="status">No activity matches this filter.</p>}
            <table>
              <thead>
                <tr>
                  {["Time", "Actor", "Method", "Route template", "Status", "Integrity"].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.logs.map((l) => (
                  <tr key={l._id}>
                    <td>{new Date(l.createdAt).toLocaleString()}</td>
                    <td>{l.actor?.slice(-8) || "—"}</td>
                    <td>
                      {l.method} {l.exportFormat}
                    </td>
                    <td>
                      {l.module}
                      {l.route}
                    </td>
                    <td>{l.status}</td>
                    <td className={l.integrity === "Mismatch" ? "text-red-600 font-bold" : ""}>
                      {l.integrity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="row">
              <button disabled={page === 1} onClick={() => turn(page - 1)}>
                Previous
              </button>
              {page}
              <button disabled={!data.moreLogs} onClick={() => turn(page + 1)}>
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </View>
  )
}
