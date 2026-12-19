import { useEffect, useState } from "react"
import { BadgeCheck, ShieldAlert } from "lucide-react"
import { useParams } from "react-router-dom"
import api from "../services/api"
import logo from "../assets/vividnex-logo.jpeg"

function CertificateVerification() {
  const { token } = useParams()
  const [certificate, setCertificate] = useState(null)
  const [status, setStatus] = useState("loading")

  useEffect(() => {
    let active = true
    api.get(`/learning/public/certificates/${encodeURIComponent(token || "")}`)
      .then((response) => {
        if (!active) return
        setCertificate(response.data.certificate || null)
        setStatus(response.data.valid ? "valid" : "invalid")
      })
      .catch(() => {
        if (active) setStatus("invalid")
      })
    return () => {
      active = false
    }
  }, [token])

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
      <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl">
        <img src={logo} alt="VividNex" className="mx-auto mb-6 h-12 w-auto object-contain" />
        {status === "loading" ? (
          <div role="status" className="text-sm text-slate-500">Checking the certificate registry…</div>
        ) : status === "valid" ? (
          <>
            <BadgeCheck size={44} className="mx-auto mb-3 text-emerald-600" />
            <h1 className="text-2xl font-bold text-slate-900">Certificate verified</h1>
            <p className="mt-2 text-sm text-slate-500">This certificate is active in the VividNex registry.</p>
            <dl className="mt-7 space-y-4 rounded-2xl bg-slate-50 p-5 text-left">
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Learner</dt><dd className="mt-1 font-semibold text-slate-900">{certificate.learnerName}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Course</dt><dd className="mt-1 font-semibold text-slate-900">{certificate.courseTitle}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Certificate ID</dt><dd className="mt-1 font-mono text-sm text-slate-800">{certificate.certificateId}</dd></div>
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Completed</dt><dd className="mt-1 text-slate-800">{new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(new Date(certificate.completedAt))}</dd></div>
              {certificate.expiresAt && <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Valid through</dt><dd className="mt-1 text-slate-800">{new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(new Date(certificate.expiresAt))}</dd></div>}
            </dl>
            <p className="mt-5 text-xs text-slate-500">{certificate.issuer}</p>
          </>
        ) : (
          <>
            <ShieldAlert size={44} className="mx-auto mb-3 text-rose-600" />
            <h1 className="text-2xl font-bold text-slate-900">Certificate not verified</h1>
            <p className="mt-2 text-sm text-slate-500">This certificate is invalid, expired, revoked, or unavailable.</p>
          </>
        )}
      </section>
    </main>
  )
}

export default CertificateVerification
