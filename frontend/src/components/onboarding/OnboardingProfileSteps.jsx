import { Plus, Trash2 } from "lucide-react"

const fieldClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"

function Field({ label, value, onChange, type = "text", required = false, ...props }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-300">{label}{required ? " *" : ""}</span>
      <input
        className={fieldClass}
        type={type}
        value={value || ""}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
    </label>
  )
}

function AddressFields({ title, value = {}, onChange }) {
  const set = (key, next) => onChange({ ...value, [key]: next })
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{title}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Address line 1" value={value.line1} onChange={(next) => set("line1", next)} required />
        <Field label="Address line 2" value={value.line2} onChange={(next) => set("line2", next)} />
        <Field label="City" value={value.city} onChange={(next) => set("city", next)} required />
        <Field label="State" value={value.state} onChange={(next) => set("state", next)} required />
        <Field label="Country" value={value.country} onChange={(next) => set("country", next)} required />
        <Field label="PIN / Postal code" value={value.postalCode} onChange={(next) => set("postalCode", next)} required />
      </div>
    </div>
  )
}

function OnboardingProfileSteps({ step, profile, onChange, employee }) {
  const update = (key, value) => onChange({ ...profile, [key]: value })

  if (step === 1) {
    return (
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
            <p className="text-xs text-slate-500">Full name</p><p className="mt-1 text-sm font-semibold">{employee?.name || "—"}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
            <p className="text-xs text-slate-500">Official email</p><p className="mt-1 break-all text-sm font-semibold">{employee?.email || "—"}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
            <p className="text-xs text-slate-500">Designation</p><p className="mt-1 text-sm font-semibold">{employee?.designation || "—"}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
            <p className="text-xs text-slate-500">Department</p><p className="mt-1 text-sm font-semibold">{employee?.department || "—"}</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Personal email" value={profile.personalEmail} onChange={(value) => update("personalEmail", value)} type="email" autoComplete="email" required />
          <Field label="Mobile number" value={profile.mobile} onChange={(value) => update("mobile", value)} type="tel" autoComplete="tel" required />
          <Field label="Alternate contact number" value={profile.alternatePhone} onChange={(value) => update("alternatePhone", value)} type="tel" />
          <Field label="Date of birth" value={profile.dateOfBirth?.slice?.(0, 10) || profile.dateOfBirth} onChange={(value) => update("dateOfBirth", value)} type="date" />
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-300">Gender (optional)</span>
            <select className={fieldClass} value={profile.gender || ""} onChange={(event) => update("gender", event.target.value)}>
              <option value="">Prefer not to say</option>
              {["Male", "Female", "Non-binary", "Prefer not to say"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-300">Blood group (optional)</span>
            <select className={fieldClass} value={profile.bloodGroup || ""} onChange={(event) => update("bloodGroup", event.target.value)}>
              <option value="">Not provided</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
      </div>
    )
  }

  if (step === 2) {
    return (
      <div className="space-y-5">
        <AddressFields title="Current address" value={profile.currentAddress} onChange={(value) => update("currentAddress", value)} />
        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={Boolean(profile.sameAsCurrentAddress)}
            onChange={(event) => update("sameAsCurrentAddress", event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          Permanent address is the same as my current address
        </label>
        {!profile.sameAsCurrentAddress && (
          <AddressFields title="Permanent address" value={profile.permanentAddress} onChange={(value) => update("permanentAddress", value)} />
        )}
      </div>
    )
  }

  if (step === 3) {
    const contacts = profile.emergencyContacts || []
    return (
      <div className="space-y-4">
        {contacts.map((contact, index) => (
          <div key={index} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">Emergency contact {index + 1}</h3>
              <button type="button" onClick={() => update("emergencyContacts", contacts.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove emergency contact ${index + 1}`} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"><Trash2 size={16} /></button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["name", "Contact name", "text"],
                ["relationship", "Relationship", "text"],
                ["phone", "Phone number", "tel"],
                ["alternatePhone", "Alternate phone", "tel"]
              ].map(([key, label, type]) => (
                <Field key={key} label={label} type={type} required={key !== "alternatePhone"} value={contact[key]} onChange={(value) => update("emergencyContacts", contacts.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item))} />
              ))}
            </div>
          </div>
        ))}
        <button type="button" onClick={() => update("emergencyContacts", [...contacts, { name: "", relationship: "", phone: "", alternatePhone: "" }])} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 dark:border-blue-900 dark:text-blue-300"><Plus size={16} /> Add emergency contact</button>
      </div>
    )
  }

  if (step === 4) {
    const rows = profile.education || []
    return (
      <div className="space-y-4">
        {rows.map((row, index) => (
          <div key={row._id || index} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-bold">Education {index + 1}</h3><button type="button" onClick={() => update("education", rows.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove education ${index + 1}`} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"><Trash2 size={16} /></button></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["qualification", "Qualification"],
                ["institution", "Institution"],
                ["university", "University"],
                ["specialization", "Specialization"],
                ["passingYear", "Passing year"],
                ["grade", "Grade / percentage"]
              ].map(([key, label]) => <Field key={key} label={label} type={key === "passingYear" ? "number" : "text"} value={row[key]} onChange={(value) => update("education", rows.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item))} />)}
            </div>
          </div>
        ))}
        <button type="button" onClick={() => update("education", [...rows, { qualification: "", institution: "", university: "", specialization: "", passingYear: "", grade: "" }])} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 dark:border-blue-900 dark:text-blue-300"><Plus size={16} /> Add education</button>
      </div>
    )
  }

  if (step === 5) {
    const rows = profile.previousEmployment || []
    return (
      <div className="space-y-4">
        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={Boolean(profile.noPreviousEmployment)}
            onChange={(event) => {
              const noPreviousEmployment = event.target.checked
              onChange({
                ...profile,
                noPreviousEmployment,
                previousEmployment: noPreviousEmployment ? [] : profile.previousEmployment
              })
            }}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          I have no previous employment
        </label>
        {!profile.noPreviousEmployment && (
          <>
            {rows.map((row, index) => (
              <div key={row._id || index} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-bold">Previous employer {index + 1}</h3><button type="button" onClick={() => update("previousEmployment", rows.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove employment ${index + 1}`} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"><Trash2 size={16} /></button></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ["companyName", "Company name", "text"],
                    ["designation", "Designation", "text"],
                    ["joiningDate", "Joining date", "date"],
                    ["leavingDate", "Leaving date", "date"],
                    ["experienceYears", "Experience (years)", "number"]
                  ].map(([key, label, type]) => <Field key={key} label={label} type={type} value={row[key]?.slice?.(0, 10) || row[key]} onChange={(value) => update("previousEmployment", rows.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item))} />)}
                  <label className="block space-y-1.5 sm:col-span-2"><span className="text-xs font-semibold text-slate-500 dark:text-slate-300">Responsibilities</span><textarea rows={3} className={fieldClass} value={row.responsibilities || ""} onChange={(event) => update("previousEmployment", rows.map((item, itemIndex) => itemIndex === index ? { ...item, responsibilities: event.target.value } : item))} /></label>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => update("previousEmployment", [...rows, { companyName: "", designation: "", joiningDate: "", leavingDate: "", experienceYears: "", responsibilities: "" }])} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 dark:border-blue-900 dark:text-blue-300"><Plus size={16} /> Add previous employment</button>
          </>
        )}
      </div>
    )
  }

  return null
}

export default OnboardingProfileSteps
