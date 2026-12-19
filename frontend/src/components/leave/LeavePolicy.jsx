import { Form } from "../Workspace"
import { useData } from "../../services/workspace"
export default function LeavePolicy() {
  const { data, error, reload } = useData("/policies")
  const year = ["year", "Calendar year", "number"]
  const type = [
    "type",
    "Leave type",
    [
      ...new Set([
        ...(data?.types || []),
        ...(data?.policies.flatMap((p) => Object.keys(p.limits)) || []),
      ]),
    ],
  ]
  return (
    <details className="workspace panel">
      <summary>Annual leave limits</summary>
      {error}
      {data && (
        <>
          <Form
            path="/policies/leave"
            fields={[["year", "Calendar year", "number"], ...data.types.map((k) => [k, k, "number"])]}
            label="Set limits"
            confirm="Change balances for all employees for this year? Existing approvals will remain."
            done={reload}
          />
          <h3>Additional leave type</h3>
          <Form
            path="/policies/type"
            fields={[year, ["type", "Name"], ["limit", "Annual days"]]}
            label="Add type"
            done={reload}
          />
          <h3>Accrual and limits</h3>
          <p>
            Zero monthly credit gives the full annual allowance immediately. Otherwise only completed
            calendar months accrue, up to the annual limit. Zero caps disable new carry or encashment
            entries.
          </p>
          <Form
            path="/policies/rules"
            fields={[
              year,
              type,
              ["monthly", "Days per completed month"],
              ["carryCap", "Carry limit"],
              ["cashCap", "Encashment limit"],
            ]}
            label="Save rule"
            confirm="Apply this rule to all employees for this year?"
            done={reload}
          />
          {data.rules.map((r) => (
            <p key={r._id}>
              {r.year} · {r.type} · Monthly {r.monthly} · Carry {r.carryCap} · Encash {r.cashCap}
            </p>
          ))}
          <h3>Record approved leave adjustments</h3>
          <p>
            Use current year only. Carry credits prior unused days. Encashment deducts approved days
            only. No funds are transferred.
          </p>
          <Form
            path="/policies/credits"
            fields={[
              year,
              type,
              ["employeeId", "Employee ID"],
              ["action", "Action", ["Carry", "Encash"]],
              ["days", "Days"],
              ["reference", "Unique HR approval reference"],
            ]}
            label="Record adjustment"
            confirm="Confirm the approved adjustment to this employee’s balance?"
            done={reload}
          />
          {data.entries.map((row) => (
            <p key={row._id}>
              {row.year} · {row.employeeId} · {row.type} · {row.action} {row.days} · {row.reference}
            </p>
          ))}
          {data.policies.map((p) => (
            <p key={p.year}>
              {p.year} ·{" "}
              {Object.entries(p.limits)
                .map(([k, v]) => k + " " + v)
                .join(" · ")}
            </p>
          ))}
        </>
      )}
    </details>
  )
}
