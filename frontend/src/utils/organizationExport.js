import api from "../services/api"
import toast from "react-hot-toast"
import { download } from "./reportExport"

// Render only expanded, visible nodes. XML text nodes prevent markup injection.
export async function exportChart(container, people) {
  try {
    const nodes = Array.from(container.querySelectorAll("li[data-person]"))
    if (!nodes.length) return
    const rows = nodes.map((node) => {
      const user = people.get(node.dataset.person)
      let depth = 0
      for (
        let parent = node.parentElement.closest("li[data-person]");
        parent;
        parent = parent.parentElement.closest("li[data-person]")
      )
        depth++
      return {
        depth,
        title: user.name,
        detail: [user.designation, user.department].filter(Boolean).join(" · "),
      }
    })
    const width = rows.reduce(
      (w, r) => Math.max(w, 80 + r.depth * 32 + Math.max(r.title.length, r.detail.length) * 16),
      480,
    )
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    svg.setAttribute("width", width)
    svg.setAttribute("height", 70 + rows.length * 62)
    function add(tag, attrs, text) {
      const item = document.createElementNS(svg.namespaceURI, tag)
      for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value)
      if (text) item.textContent = text
      svg.appendChild(item)
    }
    add("rect", { width: "100%", height: "100%", fill: "#f1f5f9" })
    add("text", { x: 20, y: 32, fill: "#17448c", "font-size": 19 }, "VividNex · Organization")
    rows.forEach(({ depth, title, detail }, i) => {
      const x = 20 + depth * 32,
        y = 50 + i * 62
      if (depth) add("path", { d: `M ${x - 16} ${y - 8} v34 h16`, fill: "none", stroke: "#2563eb" })
      add("rect", { x, y, width: width - x - 20, height: 54, rx: 7, fill: "white" })
      add("text", { x: x + 12, y: y + 22, fill: "#0f172a", "font-size": 16 }, title)
      add("text", { x: x + 12, y: y + 42, fill: "#475569", "font-size": 13 }, detail)
    })
    await api.post("/privacy/export", { type: "SVG" })
    download("VividNex-organization.svg", new XMLSerializer().serializeToString(svg), "image/svg+xml")
  } catch {
    toast.error("Unable to export this chart")
  }
}
