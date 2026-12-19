import { Form } from "../Workspace"
import { useData } from "../../services/workspace"
import api from "../../services/api"
import toast from "react-hot-toast"
import { download, exportReport } from "../../utils/reportExport"
export default function DeductionReview({ month }) {
  const { data, error, reload } = useData("/policies/deductions?month=" + month)
  const fields = [
    "department",
    "jurisdiction",
    "reference",
    "records",
    "pf",
    "esi",
    "tds",
    "professionalTax",
  ]
  return (
    <details className="workspace panel">
      <summary>Statutory deduction review · {month}</summary>
      <p>
        Only recorded amounts from locked or paid payroll are included. Confirm that the entire
        department shares one jurisdiction for this month. This worksheet does not calculate eligibility
        or submit filings.
      </p>
      {error && <p role="alert">{error}</p>}
      {data && (
        <div className="row">
          <button
            type="button"
            onClick={async () => {
              try {
                const result = await api.get("/policies/journal", { params: { month } })
                download(
                  "VividNex-journal-" + month + ".json",
                  JSON.stringify(result.data, null, 2),
                  "application/json",
                )
              } catch (err) {
                toast.error(err.response?.data?.message || "Journal unavailable")
              }
            }}
          >
            Export payroll journal (JSON)
          </button>
          <p>
            All departments · locked or paid payroll in paise. Review clearing accounts before ERP
            import. No posting or transfer.
          </p>
        </div>
      )}
      {data?.missing.length > 0 && (
        <Form
          path="/policies/deductions"
          label="Record jurisdiction"
          fields={[
            ["department", "Department", data.missing],
            ["jurisdiction", "Jurisdiction"],
            ["reference", "Policy approval reference"],
          ]}
          extra={{ month }}
          done={reload}
          confirm="Save this department and jurisdiction for this month? This record is permanent."
        />
      )}
      {data?.rows.map((r) => (
        <p key={r._id}>
          {r.department} · {r.jurisdiction} · {r.records} records · PF ₹{r.pf} · ESI ₹{r.esi} · TDS ₹
          {r.tds} · Professional tax ₹{r.professionalTax}
        </p>
      ))}
      {data?.rows.some((r) => r.records > 0) && (
        <button
          onClick={() =>
            exportReport("Excel XLSX", "Deduction review", [
              ["Month", ...fields],
              ...data.rows.map((r) => [month, ...fields.map((key) => r[key])]),
            ])
          }
        >
          Download configured departments (INR)
        </button>
      )}
    </details>
  )
}
