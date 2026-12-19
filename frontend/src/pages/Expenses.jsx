import ListControls from "../components/ListControls"
import { useState } from "react"
import api from "../services/api"
import { View, Form, FileLink, History } from "../components/Workspace"
import { useData } from "../services/workspace"
const money = (paise) => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" })
export default function Expenses({ user }) {
  const [filters, change] = useState({ page: 1, q: "" })
  const query = new URLSearchParams(filters).toString()
  const { data, error, reload } = useData("/expenses?" + query)
  const category = ["category", "Category", data?.categories]
  const amount = ["paise", "Amount in paise (INR)", "number"]
  return (
    <View title="Expenses and travel" error={error}>
      {data && (
        <>
          <div className="panel">
            <h2>New claim</h2>
            <Form
              path="/expenses"
              done={reload}
              label="Save draft"
              fields={[
                ["kind", "Claim", ["Expense", "Travel", "Advance"]],
                category,
                amount,
                ["date", "Date", "date"],
                ["purpose", "Purpose"],
                ["center", "Cost center"],
                ["file", "Receipt or evidence", "file", true],
              ]}
            />
            {data.limits.map((l) => (
              <span className="mr-4" key={l.category}>
                {l.category} limit {money(l.paise)}
              </span>
            ))}
            {["Admin", "HR"].includes(user.role) && (
              <Form
                path="/expenses/limits"
                fields={[category, amount]}
                label="Set category limit"
                done={reload}
              />
            )}
          </div>
          <div className="row">
            {["Submitted", "Approved", "Reimbursed"].map((s) => (
              <strong key={s}>
                {s} · {money(data.amounts[s] || 0)}
              </strong>
            ))}
          </div>
          <ListControls
            label="Find claim"
            hint="Employee ID, status, date or category"
            filters={filters}
            change={change}
            data={data}
          >
            <a className="underline" href={api.defaults.baseURL + "/expenses/export.csv?" + query}>
              Download matching claims
            </a>
          </ListControls>
          {data.items.map((r) => (
            <article key={r._id} className="panel">
              <h2>
                {r.kind} · {r.category} · {money(r.paise)} · {r.status}
              </h2>
              <p>
                {r.employeeId} · {r.department} · {r.date} · {r.center} · {r.purpose} {r.reference}
              </p>
              {r.duplicate && <strong>Possible duplicate. Explain your review before approving.</strong>}
              <FileLink row={r} path="/expenses" />
              {r.receipts?.map((file) => (
                <p key={file._id}>
                  <a
                    className="underline"
                    href={api.defaults.baseURL + "/expenses/" + r._id + "/receipts/" + file._id}
                  >
                    Download {file.name}
                  </a>
                </p>
              ))}
              {r.payrollMonth && <p>Payroll · {r.payrollMonth}</p>}
              {r.status === "Draft" && (
                <details key={r.__v}>
                  <summary>Edit draft and receipts</summary>
                  <Form
                    method="put"
                    path={"/expenses/" + r._id}
                    extra={{ version: r.__v }}
                    done={reload}
                    label="Save changes"
                    fields={[
                      ["kind", "Claim", ["Expense", "Travel", "Advance"]],
                      category,
                      amount,
                      ["date", "Date", "date"],
                      ["purpose", "Purpose"],
                      ["center", "Cost center"],
                    ].map(([key, title, type]) => [key, title, type, false, r[key]])}
                  />
                  <Form
                    path={"/expenses/" + r._id + "/receipts"}
                    fields={[["file", "Additional receipt", "file"]]}
                    extra={{ version: r.__v }}
                    done={reload}
                    label="Attach"
                  />
                </details>
              )}
              <History items={r.history} />
              {r.actions.map((action) => (
                <Form
                  key={action}
                  extra={{ action }}
                  fields={
                    action === "Include in payroll"
                      ? [["month", "Pending payroll month", "month"]]
                      : action === "Remove from payroll"
                        ? []
                        : action === "Record reimbursement"
                          ? [
                              ["reference", "Completed payment reference"],
                              ["month", "Legacy paid month only", "month", true],
                            ]
                          : [
                              [
                                "note",
                                "Review note",
                                "text",
                                action !== "Reject" && !(r.duplicate && action.endsWith("Approval")),
                              ],
                            ]
                  }
                  path={"/expenses/" + r._id}
                  confirm={action + " this claim? This records history only."}
                  done={reload}
                  label={action}
                />
              ))}
            </article>
          ))}
        </>
      )}
    </View>
  )
}
