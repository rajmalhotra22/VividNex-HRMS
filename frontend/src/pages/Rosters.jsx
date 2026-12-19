import { useState } from "react"
import { Form, View, History } from "../components/Workspace"
import { useData, save } from "../services/workspace"
export default function Rosters({ user }) {
  const [date, set] = useState(new Date(Date.now() + 19800000).toISOString().slice(0, 10))
  const [span, change] = useState(7)
  const { data, error, reload } = useData("/rosters?from=" + date)
  const shift = ["shift", "Template", data?.shifts.map((s) => s.name)]
  return (
    <View title="Shift roster · IST" error={error}>
      {data && (
        <>
          {["Admin", "HR"].includes(user.role) && (
            <details className="panel">
              <summary>New template</summary>
              <Form
                path="/rosters/templates"
                done={reload}
                fields={[
                  ["name", "Name"],
                  ["kind", "Type", ["Morning", "Evening", "Night", "Flexible", "Custom"]],
                  ["start", "Start", "time"],
                  ["end", "End", "time"],
                  ["breakMinutes", "Break minutes", "number"],
                  ["grace", "Grace minutes", "number"],
                  ["overtime", "Overtime threshold after end (min)", "number"],
                ]}
                label="Create"
              />
            </details>
          )}
          {user.role !== "Employee" && data.shifts.length > 0 && (
            <div className="panel">
              <details>
                <summary>Schedule a rotation</summary>
                <p>
                  Enter one template per week, separated by commas. The sequence repeats. Available
                  templates are {data.shifts.map((s) => s.name).join(", ")}.
                </p>
                <p>
                  Leave IDs blank for all eligible department members. Managers are excluded from their
                  own batch. Company and department closures are skipped. Any conflict cancels the batch.
                </p>
                <Form
                  path="/rosters/rotation"
                  done={reload}
                  label="Schedule rotation"
                  confirm="Assign this rotation to the selected people? Blank IDs include the eligible department."
                  fields={[
                    ["department", "Department", "text", false, user.department],
                    ["employees", "Employee IDs separated by commas", "text", true],
                    ["sequence", "Weekly templates"],
                    ["start", "First day", "date"],
                    ["weeks", "Weeks (1–8)", "number"],
                    [
                      "off",
                      "Days off, e.g. 0,6 (Sunday, Saturday). Blank uses company week",
                      "text",
                      true,
                    ],
                  ]}
                />
              </details>
              <Form
                fields={[["employeeId", "Employee ID"], shift, ["date", "Starting day", "date"]]}
                done={reload}
                path="/rosters"
                label="Assign shift"
              />
            </div>
          )}
          <div className="row">
            <input
              type="date"
              aria-label="First visible day"
              value={date}
              onChange={(e) => e.target.value && set(e.target.value)}
            />
            <button onClick={() => change(span === 7 ? 31 : 7)}>
              {span === 7 ? "31 days" : "7 days"}
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: span }, (_, i) => {
              const day = new Date(Date.parse(date) + i * 86400000).toISOString().slice(0, 10)
              return (
                <div
                  key={day}
                  className="panel"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const id = e.dataTransfer.getData("roster")
                    if (data.items.some((r) => r._id === id) && confirm("Move to " + day + "?"))
                      save("/rosters/" + id, { date: day }, reload)
                  }}
                >
                  <h2>{day}</h2>
                  {data.items
                    .filter((r) => r.date === day)
                    .map((r) => (
                      <div
                        key={r._id}
                        className="space-y-2 border-l-4 border-blue-500 pl-3"
                        draggable={user._id !== r.employee && !r.swap?.peer}
                        onDragStart={(e) => e.dataTransfer.setData("roster", r._id)}
                      >
                        <strong>
                          {r.employeeId} · {r.shift}
                        </strong>
                        <p>
                          {[r.starts, r.ends]
                            .map((t) =>
                              new Date(t).toLocaleTimeString("en-IN", {
                                timeZone: "Asia/Kolkata",
                                timeStyle: "short",
                              }),
                            )
                            .join(" – ")}
                        </p>
                        <History items={r.history} />
                        {r.swap?.peer ? (
                          <div>
                            <p>
                              {r.swap.state} · {r.swap.employeeId} · {r.swap.shift}
                            </p>
                            {["Accept", "Approve", "Decline"]
                              .filter(
                                (action) =>
                                  action === "Decline" ||
                                  (action === "Accept"
                                    ? r.employee === user._id && r.swap.state === "Invited"
                                    : r.employee !== user._id &&
                                      r.swap.employeeId !== user.employeeId &&
                                      r.swap.state === "Pending review"),
                              )
                              .map((action) => (
                                <button
                                  key={action}
                                  onClick={() => {
                                    if (confirm(action + " this swap?"))
                                      save("/rosters/" + r._id + "/swap", { action }, reload)
                                  }}
                                >
                                  {action} swap
                                </button>
                              ))}
                          </div>
                        ) : r.employee === user._id ? (
                          <>
                            {!r.request && (
                              <Form
                                fields={[["employeeId", "Colleague ID"]]}
                                path={"/rosters/" + r._id + "/swap"}
                                extra={{ action: "Invite" }}
                                label="Offer same-day swap"
                                done={reload}
                              />
                            )}
                            {r.request && <p>Requested · {r.request}</p>}
                            <Form
                              fields={[shift]}
                              done={reload}
                              path={"/rosters/" + r._id}
                              label="Request change"
                            />
                          </>
                        ) : (
                          r.request && (
                            <div className="row">
                              {r.request}
                              {["Approve", "Decline"].map((decision) => (
                                <button
                                  key={decision}
                                  onClick={() => save("/rosters/" + r._id, { decision }, reload)}
                                >
                                  {decision}
                                </button>
                              ))}
                            </div>
                          )
                        )}
                      </div>
                    ))}
                </div>
              )
            })}
          </div>
        </>
      )}
    </View>
  )
}
