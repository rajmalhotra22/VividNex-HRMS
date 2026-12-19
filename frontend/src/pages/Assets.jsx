import ListControls from "../components/ListControls"
import api from "../services/api"
import { useState } from "react"
import { Form, View, History } from "../components/Workspace"
import { useData } from "../services/workspace"
const details = ["vendor", "brand", "model", "serialNumber", "location", "purchaseDate", "warranty"].map(
  (k) => [k, k, ["purchaseDate", "warranty"].includes(k) ? "date" : "text", true],
)
export default function Assets({ user }) {
  const [filters, change] = useState({ page: 1, q: "" })
  const query = new URLSearchParams(filters).toString()
  const { data, error, reload } = useData("/assets?" + query)
  const [qr, set] = useState("")
  const hr = ["HR", "Admin"].includes(user.role)
  return (
    <View title="Equipment and inventory" error={error}>
      {data && (
        <>
          {hr && (
            <details className="panel">
              <summary>Add inventory</summary>
              <Form
                path="/assets"
                label="Register"
                fields={[
                  ["assetId", "Asset ID"],
                  ["assetName", "Name"],
                  ["category", "Category", data.categories],
                  ...details,
                ]}
                done={reload}
              />
            </details>
          )}
          <ListControls
            label="Find asset"
            hint="ID, name, category or status"
            filters={filters}
            change={change}
            data={data}
          >
            <span>{data.available} available</span>
            {hr && (
              <a className="underline" href={api.defaults.baseURL + "/assets/export.csv?" + query}>
                Export matching inventory
              </a>
            )}
          </ListControls>
          {data.items.map((a) => (
            <article key={a._id} className="panel">
              <h2>
                {a.assetId} · {a.assetName} · {a.state}
              </h2>
              <p>
                {a.category} · {a.condition} · {a.status} {a.inventoryDepartment} {a.location}
              </p>
              {a.warranty && (
                <p
                  className={
                    Date.parse(a.warranty) < Date.now() + 30 * 86400000 ? "font-bold text-amber-600" : ""
                  }
                >
                  Warranty ends {a.warranty.slice(0, 10)}
                </p>
              )}
              {hr && (
                <>
                  <button
                    onClick={async () =>
                      set({
                        id: a._id,
                        url: await (await import("qrcode")).default.toDataURL(a.assetId),
                      })
                    }
                  >
                    Show QR label
                  </button>
                  {qr.id === a._id && (
                    <a href={qr.url} download="label.png">
                      <img alt={a.assetId} src={qr.url} />
                    </a>
                  )}
                  <History items={a.history} />
                  <details>
                    <summary>Private inventory files ({a.evidence?.length || 0})</summary>
                    <Form
                      path={"/assets/" + a._id + "/evidence"}
                      fields={[
                        ["kind", "File type", ["Photo", "Invoice", "Maintenance"]],
                        ["file", "Image or PDF", "file"],
                      ]}
                      label="Attach"
                      done={reload}
                    />
                    {a.evidence?.map((file) => {
                      const url = api.defaults.baseURL + "/assets/" + a._id + "/evidence/" + file._id
                      return (
                        <div key={file._id}>
                          {file.kind === "Photo" && (
                            <img
                              loading="lazy"
                              className="max-h-48 rounded-lg"
                              src={url + "?preview=1"}
                              alt={a.assetName}
                            />
                          )}
                          <a className="underline" href={url}>
                            {file.kind} · {file.name}
                          </a>
                        </div>
                      )
                    })}
                  </details>
                  <details>
                    <summary>Edit details</summary>
                    <Form
                      path={"/assets/" + a._id}
                      extra={{ action: "Edit" }}
                      done={reload}
                      label="Save"
                      fields={details.map((f) => [
                        ...f,
                        f[2] === "date" ? a[f[0]]?.slice(0, 10) : a[f[0]],
                      ])}
                    />
                  </details>
                </>
              )}
              <div className="row">
                {a.actions.map((action) => (
                  <Form
                    key={action}
                    path={"/assets/" + a._id}
                    fields={
                      ["Assign", "Transfer"].includes(action)
                        ? [["employeeId", "Employee ID"]]
                        : ["Return", "Maintenance", "Available", "Damaged", "Lost"].includes(action)
                          ? [["note", "Condition or repair note"]]
                          : []
                    }
                    done={reload}
                    extra={{ action }}
                    label={action}
                    confirm={action + " " + a.assetId + "?"}
                  />
                ))}
              </div>
            </article>
          ))}
        </>
      )}
    </View>
  )
}
