import { Download, X } from "lucide-react"
import toast from "react-hot-toast"

import { downloadOfferLetter } from "../../utils/downloadOfferLetter"
import { formatIndiaDate } from "../../utils/recruitmentUtils"

export default function OfferPreview({ offer, onClose }) {
  async function download() {
    try {
      await downloadOfferLetter(offer)
    } catch {
      toast.error("Unable to create offer letter PDF")
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 sm:p-6">
      <section role="dialog" aria-modal="true" aria-label="Offer letter preview" className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-slate-100 shadow-2xl">
        <header className="flex items-center justify-between bg-[#0B1B36] px-5 py-3 text-white">
          <div>
            <p className="text-sm font-bold">Offer letter preview</p>
            <p className="text-xs text-blue-200">A4 · VividNex HRMS · Not sent automatically</p>
          </div>
          <div className="flex gap-2">
            <button onClick={download} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-blue-800">
              <Download size={15} /> Download PDF
            </button>
            <button onClick={onClose} aria-label="Close preview" className="rounded-lg p-2 hover:bg-white/10"><X size={17} /></button>
          </div>
        </header>
        <div className="overflow-y-auto p-4 sm:p-8">
          <article className="mx-auto min-h-[900px] max-w-[650px] bg-white px-10 py-10 shadow-lg sm:px-16">
            <div className="flex items-center gap-4 border-b-2 border-blue-700 pb-5">
              <img src="/vividnex-logo.jpeg" alt="VividNex" className="h-14 w-14 rounded-lg object-contain" />
              <div>
                <h1 className="text-2xl font-bold text-[#0B1B36]">VividNex</h1>
                <p className="text-[10px] tracking-[0.25em] text-blue-700">PEOPLE & CULTURE</p>
              </div>
            </div>
            <p className="mt-8 text-right text-xs text-slate-500">Date: {formatIndiaDate(offer.createdAt)}</p>
            <p className="mt-8 text-sm font-bold text-slate-800">{offer.application?.candidate?.name}</p>
            <p className="text-sm text-slate-500">{offer.application?.candidate?.email}</p>
            <h2 className="mt-10 text-center text-lg font-bold tracking-wide text-blue-900">LETTER OF OFFER</h2>
            <div className="mt-8 space-y-5 text-sm leading-7 text-slate-700">
              <p>Dear {offer.application?.candidate?.name},</p>
              <p>We are pleased to offer you the position of <strong>{offer.designation}</strong> in the <strong>{offer.department?.name}</strong> department at VividNex.</p>
              <p>Your annual compensation will be <strong>₹{Number(offer.salary).toLocaleString("en-IN")}</strong>. The salary structure is described below.</p>
              <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4">{offer.salaryStructure || "Compensation will be administered in accordance with company policy."}</p>
              <p>Your proposed joining date is <strong>{formatIndiaDate(offer.joiningDate)}</strong>. This offer is valid until <strong>{formatIndiaDate(offer.expiresAt)}</strong>.</p>
              <p>You will report to <strong>{offer.reportingManager?.name || "your assigned reporting manager"}</strong>.</p>
              <p>Please contact the VividNex People & Culture team to confirm your acceptance.</p>
            </div>
            <div className="mt-20 grid grid-cols-2 gap-10 text-xs text-slate-500">
              <div className="border-t border-slate-300 pt-2">For VividNex</div>
              <div className="border-t border-slate-300 pt-2">Candidate acceptance</div>
            </div>
            <p className="mt-16 border-t border-slate-200 pt-4 text-center text-[10px] text-slate-400">VividNex HRMS | Confidential offer document</p>
          </article>
        </div>
      </section>
    </div>
  )
}
