import { useEffect, useState } from "react"
import { Download, FileText, X } from "lucide-react"
import { createOnboardingPdf } from "../../utils/onboardingPdf"

function OnboardingLetterPreview({ document, onClose }) {
  const [url, setUrl] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    let objectUrl = ""
    async function prepare() {
      try {
        const blob = await createOnboardingPdf(document)
        objectUrl = URL.createObjectURL(blob)
        if (active) setUrl(objectUrl)
      } catch (requestError) {
        if (active) setError(requestError.message || "Unable to generate this PDF")
      } finally {
        if (active) setLoading(false)
      }
    }
    prepare()
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [document])

  function download() {
    if (!url) return
    const anchor = window.document.createElement("a")
    anchor.href = url
    anchor.download = `${document.referenceNumber}.pdf`
    anchor.click()
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="onboarding-pdf-title">
      <section className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700 sm:px-6">
          <div className="flex items-center gap-3"><span className="rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-950/50"><FileText size={18} /></span><div><h2 id="onboarding-pdf-title" className="text-sm font-bold">{document.type}</h2><p className="text-xs text-slate-500">{document.referenceNumber} · Version {document.version}</p></div></div>
          <div className="flex gap-2"><button onClick={download} disabled={!url} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"><Download size={15} />Download</button><button onClick={onClose} aria-label="Close preview" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18} /></button></div>
        </header>
        {loading ? <div className="flex min-h-96 items-center justify-center text-sm text-slate-500">Preparing branded PDF preview…</div>
          : error ? <div role="alert" className="p-8 text-center text-sm text-rose-600">{error}</div>
            : <iframe title={`${document.type} PDF preview`} src={url} className="min-h-[65vh] flex-1 bg-slate-100" />}
      </section>
    </div>
  )
}

export default OnboardingLetterPreview
