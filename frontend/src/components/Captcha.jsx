import { RefreshCw } from "lucide-react"

function Captcha({ captcha, refreshCaptcha }) {
  return (
    <div className="flex items-center gap-3">

      <div
        className="flex-1 rounded-xl border border-blue-200 bg-blue-50 py-3 text-center select-none"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, transparent, transparent 8px, #dbeafe 8px, #dbeafe 10px)"
        }}
      >

        <span className="font-mono text-2xl font-bold italic tracking-[6px] text-blue-900">
          {captcha?.image ? <img className="mx-auto max-w-full" src={captcha.image} alt="Six character security code"/> : captcha?.code || "…"}
        </span>

      </div>

      <button
        type="button"
        onClick={refreshCaptcha}
        aria-label="Refresh CAPTCHA"
        className="p-3 bg-blue-50 rounded-xl text-blue-700 hover:bg-blue-100"
      >
        <RefreshCw size={22} />
      </button>

    </div>
  )
}

export default Captcha