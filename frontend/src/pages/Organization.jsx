import { exportChart } from "../utils/organizationExport"
import { useRef, useState } from "react"
import { Form, View } from "../components/Workspace"
import { useData } from "../services/workspace"
import { exportReport } from "../utils/reportExport"
function Node({ item, tree }) {
  const [open, toggle] = useState(true)
  const children = tree.get(item._id) || []
  return (
    <li data-person={item._id} className="m-2 border-l-2 border-blue-300 pl-3">
      <div className="row panel w-fit">
        {children.length > 0 && (
          <button
            aria-label={(open ? "Collapse " : "Expand ") + item.name + " reports"}
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            {open ? "−" : "+"} {children.length}
          </button>
        )}
        {item.profilePhoto && <img src={item.profilePhoto} alt="" className="size-10 rounded-full" />}
        <details>
          <summary className="cursor-pointer font-semibold">
            {item.name} {item.head && "· Department head"}
          </summary>
          {item.employeeId} · {item.department} · {item.designation}
        </details>
      </div>
      {open && (
        <ul>
          {children.map((c) => (
            <Node key={c._id} item={c} tree={tree} />
          ))}
        </ul>
      )}
    </li>
  )
}
export default function Organization({ user }) {
  const { data, error, reload } = useData("/organization")
  const [query, search] = useState("")
  const [zoom, set] = useState(1)
  const viewport = useRef(null)
  const drag = useRef(null)
  function fit() {
    const box = viewport.current
    const content = box.firstElementChild
    set(
      Math.max(
        0.01,
        Math.min(
          1,
          (box.clientWidth - 16) / content.scrollWidth,
          (box.clientHeight - 16) / content.scrollHeight,
        ),
      ),
    )
    box.scrollTo(0, 0)
  }
  const names = new Map(data?.items.map((u) => [u._id, u.name]))
  const tree = new Map()
  for (const u of data?.items || []) {
    if (!tree.has(u.manager)) tree.set(u.manager, [])
    tree.get(u.manager).push(u)
  }
  const matches = data?.items.filter((u) =>
    [u.department, u.employeeId, u.name, u.designation]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  const matchIds = new Set(matches?.map((u) => u._id))
  const parents = new Map(data?.items.map((u) => [u._id, u.manager]))
  // An ancestor match already displays all of its descendants.
  const roots = query.trim()
    ? matches?.filter((u) => {
        for (let p = u.manager; p; p = parents.get(p)) if (matchIds.has(p)) return false
        return true
      })
    : tree.get(null)
  return (
    <View title="Organization" error={error}>
      {data && (
        <>
          {["Admin", "HR"].includes(user.role) && (
            <details className="panel">
              <summary>Manage reporting lines</summary>
              <Form
                path="/organization"
                fields={[
                  ["employeeId", "Employee ID"],
                  ["manager", "Manager ID (blank to unlink)", "text", true],
                ]}
                label="Update"
                confirm="Save this reporting line?"
                done={reload}
              />
              {data.history.map((h) => (
                <p key={h._id}>
                  {new Date(h.at).toLocaleDateString()} · {names.get(h.employee) || "Inactive"} →{" "}
                  {names.get(h.manager) || "Unlinked or inactive"}
                </p>
              ))}
            </details>
          )}
          <div className="row">
            <input
              type="search"
              aria-label="Search organization"
              placeholder="Name, title or department"
              onChange={(e) => search(e.target.value)}
            />
            <input
              type="range"
              aria-label="Zoom"
              min=".01"
              max="2"
              step=".01"
              value={zoom}
              onChange={(e) => set(+e.target.value)}
            />
            <button onClick={() => set(1)}>Reset zoom</button>
            <button disabled={!roots?.length} onClick={fit}>
              Fit chart
            </button>
            <button
              disabled={!roots?.length}
              onClick={() => exportChart(viewport.current, new Map(data.items.map((u) => [u._id, u])))}
            >
              Export chart (SVG)
            </button>
            <button
              onClick={() =>
                exportReport("CSV", "Organization", [
                  ["Name", "Title", "Department", "Manager"],
                  ...data.items.map((u) => [u.name, u.designation, u.department, names.get(u.manager)]),
                ])
              }
            >
              Export full directory (CSV)
            </button>
          </div>
          <p>People without a visible reporting line are shown separately.</p>
          <div
            ref={viewport}
            role="region"
            aria-label="Reporting hierarchy"
            tabIndex={0}
            className="h-[60vh] overflow-auto cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => {
              if (
                e.button !== 0 ||
                e.pointerType === "touch" ||
                e.target.closest("summary,button,details")
              )
                return
              const box = e.currentTarget
              box.setPointerCapture(e.pointerId)
              drag.current = { x: e.clientX + box.scrollLeft, y: e.clientY + box.scrollTop }
              e.preventDefault()
            }}
            onLostPointerCapture={() => {
              drag.current = null
            }}
            onPointerMove={(e) => {
              if (drag.current && e.currentTarget.hasPointerCapture(e.pointerId))
                e.currentTarget.scrollTo(drag.current.x - e.clientX, drag.current.y - e.clientY)
            }}
          >
            <ul className="w-max" style={{ zoom }}>
              {roots?.map((u) => (
                <Node key={u._id} tree={tree} item={u} />
              ))}
            </ul>
            {!roots?.length && "No matches"}
          </div>
        </>
      )}
    </View>
  )
}
