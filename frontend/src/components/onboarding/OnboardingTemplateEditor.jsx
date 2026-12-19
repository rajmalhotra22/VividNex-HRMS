import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
const documentCategories = [
  "Profile Photograph",
  "Resume",
  "Identity Proof",
  "Address Proof",
  "Educational Certificates",
  "Experience Letter",
  "Relieving Letter",
  "Offer Acceptance",
  "Bank Supporting Document",
  "Training Certificates",
  "Other Authorized Documents"
]

const emptyTemplate = {
  name: "",
  description: "",
  department: "",
  designation: "",
  officeLocation: "",
  probationDurationDays: 90,
  collectBankDetails: false,
  requiredDocuments: [],
  policies: [],
  trainingCourses: [],
  checklistTasks: []
}

function OnboardingTemplateEditor({ template, options, policies, courses, onClose, onSave, busy }) {
  const [values, setValues] = useState(() => ({
    ...emptyTemplate,
    ...template,
    requiredDocuments: template?.requiredDocuments?.map((item) => ({ ...item })) || [],
    policies: template?.policies?.map((item) => ({
      policy: item.policy?._id || item.policy,
      required: item.required !== false
    })) || [],
    trainingCourses: template?.trainingCourses?.map((item) => ({
      course: item.course?._id || item.course,
      mandatory: item.mandatory !== false,
      dueInDays: item.dueInDays || 30
    })) || [],
    checklistTasks: template?.checklistTasks?.map((item) => ({ ...item })) || []
  }))
  const [documentCategory, setDocumentCategory] = useState("")

  function update(key, value) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function toggleSelection(key, id, checked, defaults = {}) {
    update(key, checked
      ? [...values[key], { [key === "policies" ? "policy" : "course"]: id, ...defaults }]
      : values[key].filter((item) => String(item.policy || item.course) !== String(id)))
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); onSave(values) }} className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 sm:col-span-2"><span className="text-xs font-semibold text-slate-500">Template name *</span><input required maxLength={120} className={inputClass} value={values.name} onChange={(event) => update("name", event.target.value)} /></label>
        <label className="space-y-1.5 sm:col-span-2"><span className="text-xs font-semibold text-slate-500">Description</span><textarea rows={2} maxLength={1000} className={inputClass} value={values.description} onChange={(event) => update("description", event.target.value)} /></label>
        <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Department (all if blank)</span><select className={inputClass} value={values.department} onChange={(event) => update("department", event.target.value)}><option value="">All departments</option>{options.departments?.map((item) => <option key={item._id || item.name} value={item.name}>{item.name}</option>)}</select></label>
        <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Designation (all if blank)</span><input maxLength={120} className={inputClass} value={values.designation} onChange={(event) => update("designation", event.target.value)} /></label>
        <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Office location</span><input maxLength={160} className={inputClass} value={values.officeLocation} onChange={(event) => update("officeLocation", event.target.value)} /></label>
        <label className="space-y-1.5"><span className="text-xs font-semibold text-slate-500">Probation duration (days)</span><input type="number" min="1" max="730" required className={inputClass} value={values.probationDurationDays} onChange={(event) => update("probationDurationDays", Number(event.target.value))} /></label>
      </div>

      <section className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
        <h3 className="text-sm font-bold">Required documents</h3>
        <div className="flex gap-2">
          <select className={inputClass} value={documentCategory} onChange={(event) => setDocumentCategory(event.target.value)}>
            <option value="">Choose category</option>{documentCategories.map((item) => <option key={item}>{item}</option>)}
          </select>
          <button type="button" disabled={!documentCategory || values.requiredDocuments.some((item) => item.category === documentCategory)} onClick={() => {
            update("requiredDocuments", [...values.requiredDocuments, { category: documentCategory, required: true }])
            setDocumentCategory("")
          }} className="rounded-xl bg-blue-600 px-3 text-white disabled:opacity-40"><Plus size={18} /></button>
        </div>
        {values.requiredDocuments.map((item, index) => (
          <div key={item.category} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
            <span className="flex-1 text-sm">{item.category}</span>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={item.required} onChange={(event) => update("requiredDocuments", values.requiredDocuments.map((document, itemIndex) => itemIndex === index ? { ...document, required: event.target.checked } : document))} />Required</label>
            <button type="button" aria-label="Remove document category" onClick={() => update("requiredDocuments", values.requiredDocuments.filter((_, itemIndex) => itemIndex !== index))} className="text-rose-500"><Trash2 size={16} /></button>
          </div>
        ))}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={values.collectBankDetails} onChange={(event) => update("collectBankDetails", event.target.checked)} />Collect encrypted bank details and require bank supporting document</label>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
        <h3 className="text-sm font-bold">Policies and training</h3>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500">Policies</p>
            {policies.filter((item) => item.active).map((policy) => {
              const selected = values.policies.find((item) => String(item.policy) === String(policy._id))
              return <div key={policy._id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(selected)} onChange={(event) => toggleSelection("policies", policy._id, event.target.checked, { required: true })} /><span className="flex-1">{policy.title}</span>{selected && <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={selected.required} onChange={(event) => update("policies", values.policies.map((item) => String(item.policy) === String(policy._id) ? { ...item, required: event.target.checked } : item))} />Required</label>}</div>
            })}
            {!policies.some((item) => item.active) && <p className="text-xs text-slate-400">Create policies before assigning them.</p>}
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500">Published LMS courses</p>
            {courses.filter((item) => item.status === "Published").map((course) => {
              const selected = values.trainingCourses.find((item) => String(item.course) === String(course._id))
              return <div key={course._id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(selected)} onChange={(event) => toggleSelection("trainingCourses", course._id, event.target.checked, { mandatory: true, dueInDays: 30 })} /><span className="flex-1">{course.title}</span>{selected && <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={selected.mandatory} onChange={(event) => update("trainingCourses", values.trainingCourses.map((item) => String(item.course) === String(course._id) ? { ...item, mandatory: event.target.checked } : item))} />Required</label>}</div>
            })}
            {!courses.some((item) => item.status === "Published") && <p className="text-xs text-slate-400">Publish LMS courses before assigning onboarding training.</p>}
          </div>
        </div>
        {values.trainingCourses.map((item) => {
          const course = courses.find((candidate) => String(candidate._id) === String(item.course))
          return <label key={String(item.course)} className="flex items-center gap-3 text-xs text-slate-500">{course?.title || "Course"} due in <input type="number" min="1" max="730" className={`${inputClass} max-w-24`} value={item.dueInDays} onChange={(event) => update("trainingCourses", values.trainingCourses.map((entry) => String(entry.course) === String(item.course) ? { ...entry, dueInDays: Number(event.target.value) } : entry))} /> days</label>
        })}
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
        <div className="flex items-center justify-between"><h3 className="text-sm font-bold">Checklist template</h3><button type="button" onClick={() => update("checklistTasks", [...values.checklistTasks, { title: "", description: "", category: "Employee", assignedRole: "Employee", dueInDays: 7, priority: "Medium", mandatory: true }])} className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs font-semibold text-blue-700 dark:border-blue-800 dark:text-blue-300"><Plus size={14} />Add item</button></div>
        {values.checklistTasks.map((task, index) => (
          <div key={index} className="grid gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800 sm:grid-cols-2">
            <input required maxLength={160} placeholder="Task title" className={inputClass} value={task.title} onChange={(event) => update("checklistTasks", values.checklistTasks.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item))} />
            <input maxLength={1000} placeholder="Description" className={inputClass} value={task.description} onChange={(event) => update("checklistTasks", values.checklistTasks.map((item, itemIndex) => itemIndex === index ? { ...item, description: event.target.value } : item))} />
            <select className={inputClass} value={task.category} onChange={(event) => update("checklistTasks", values.checklistTasks.map((item, itemIndex) => itemIndex === index ? { ...item, category: event.target.value } : item))}>{["HR", "IT", "Administration", "Manager", "Employee"].map((item) => <option key={item}>{item}</option>)}</select>
            <select className={inputClass} value={task.assignedRole || ""} onChange={(event) => update("checklistTasks", values.checklistTasks.map((item, itemIndex) => itemIndex === index ? { ...item, assignedRole: event.target.value } : item))}>{["", "Admin", "HR", "Manager", "Employee", "IT"].map((item) => <option key={item || "Unassigned"} value={item}>{item || "Unassigned"}</option>)}</select>
            <div className="flex items-center gap-2"><label className="text-xs text-slate-500">Due in days</label><input type="number" min="0" max="730" className={`${inputClass} max-w-24`} value={task.dueInDays} onChange={(event) => update("checklistTasks", values.checklistTasks.map((item, itemIndex) => itemIndex === index ? { ...item, dueInDays: Number(event.target.value) } : item))} /><label className="ml-auto flex items-center gap-1 text-xs"><input type="checkbox" checked={task.mandatory} onChange={(event) => update("checklistTasks", values.checklistTasks.map((item, itemIndex) => itemIndex === index ? { ...item, mandatory: event.target.checked } : item))} />Mandatory</label></div>
            <div className="flex items-center gap-2"><select className={inputClass} value={task.priority} onChange={(event) => update("checklistTasks", values.checklistTasks.map((item, itemIndex) => itemIndex === index ? { ...item, priority: event.target.value } : item))}>{["Low", "Medium", "High", "Urgent"].map((item) => <option key={item}>{item}</option>)}</select><button type="button" aria-label="Remove checklist item" onClick={() => update("checklistTasks", values.checklistTasks.filter((_, itemIndex) => itemIndex !== index))} className="rounded-lg p-2 text-rose-500"><Trash2 size={16} /></button></div>
          </div>
        ))}
        {values.checklistTasks.length === 0 && <p className="text-xs text-slate-400">No checklist items configured.</p>}
      </section>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button>
        <button disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : template?._id ? "Save template" : "Create template"}</button>
      </div>
    </form>
  )
}

export default OnboardingTemplateEditor
