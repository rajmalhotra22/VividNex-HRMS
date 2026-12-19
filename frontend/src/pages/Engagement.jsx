import ListControls from "../components/ListControls"
import { useState } from "react"
import { Form, View } from "../components/Workspace"
import { useData, save } from "../services/workspace"
export default function Engagement({ user }) {
  const [filters, change] = useState({ page: 1, q: "" })
  const query = new URLSearchParams(filters).toString()
  const { data, error, reload } = useData("/engagement?" + query)
  const [kind, set] = useState("Kudos")
  const extra =
    kind === "Event"
      ? [["date", "Event date", "date"]]
      : ["Reward", "Kudos", "Welcome", "Badge", "Employee of the month"].includes(kind)
        ? [["employeeId", "Recognize employee ID"]]
        : []
  return (
    <View title="Community" error={error}>
      {data && (
        <>
          <div className="panel">
            <h2>Today at VividNex</h2>
            {data.celebrations.map((c, i) => (
              <p key={i}>{c}</p>
            ))}
            <button onClick={() => save("/engagement/visibility", { visible: !data.visible }, reload)}>
              {data.visible ? "Hide" : "Share"} my birthday and work anniversary in Community and
              Calendar (day and month only)
            </button>
          </div>
          <div className="panel">
            <select aria-label="Post type" value={kind} onChange={(e) => set(e.target.value)}>
              {data.kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            {kind === "Reward" && (
              <p>
                Nominate a colleague for public, non-cash recognition. HR or Admin must review the
                nomination before publication.
              </p>
            )}
            <Form
              path="/engagement"
              done={reload}
              fields={[
                [
                  "body",
                  kind === "Suggestion"
                    ? "Anonymous suggestion for publication after review"
                    : "Message or question",
                  "textarea",
                ],
                ...extra,
              ]}
              extra={{ kind }}
              label="Submit"
            />
          </div>
          <ListControls
            label="Find community posts"
            hint="Message, type or recipient"
            filters={filters}
            change={change}
            data={data}
          />
          {data.items.map((r) => (
            <article key={r._id} className="panel">
              <h2>
                {r.kind} · {r.recipient || r.author} · {r.date}
              </h2>
              <p className="break-words">{r.body}</p>
              {r.kind === "Event" && (
                <button
                  disabled={r.past}
                  onClick={() =>
                    save(
                      "/engagement/" + r._id + "/respond",
                      { action: r.registered ? "Withdraw" : "Join" },
                      reload,
                    )
                  }
                >
                  {r.past ? "Event ended" : r.registered ? "Withdraw registration" : "Join event"} ·{" "}
                  {r.count}
                </button>
              )}
              {data.surveys.includes(r.kind) &&
                (r.closed ? (
                  <p>
                    {r.summary
                      ? `${r.summary.responses} responses · Mean ${r.summary.mean} / 10${r.kind === "eNPS" ? " · eNPS " + r.summary.eNPS : ""}`
                      : "Results withheld below five responses"}
                  </p>
                ) : r.voted ? (
                  <p>Response counted</p>
                ) : (
                  <Form
                    path={"/engagement/" + r._id + "/respond"}
                    done={reload}
                    fields={[["score", "Anonymous rating (0–10)", "number"]]}
                    label="Respond"
                  />
                ))}
              {["HR", "Admin"].includes(user.role) && !r.approved && <strong>Awaiting review</strong>}
              {r.canReview && !r.approved && (
                <button
                  onClick={() => {
                    if (confirm("Decline publication?"))
                      save("/engagement/" + r._id + "/review", { decision: "Decline" }, reload)
                  }}
                >
                  Decline
                </button>
              )}
              {r.canReview && (!r.approved || (data.surveys.includes(r.kind) && !r.closed)) && (
                <Form
                  path={"/engagement/" + r._id + "/review"}
                  confirm="Confirm this action?"
                  done={reload}
                  extra={{ decision: "Approve" }}
                  label={
                    r.approved
                      ? "Close survey"
                      : r.kind === "Reward"
                        ? "Publish recognition"
                        : "Publish suggestion"
                  }
                />
              )}
            </article>
          ))}
        </>
      )}
    </View>
  )
}
