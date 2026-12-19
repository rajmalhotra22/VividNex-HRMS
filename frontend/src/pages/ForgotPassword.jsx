import { Link } from "react-router-dom"
import { KeyRound } from "lucide-react"
import toast from "react-hot-toast"

import { useState, useEffect } from "react"
import api from "../services/api"
function ForgotPassword() {
  const [token] = useState(() => location.hash.slice(1))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  useEffect(() => {
    if (token) history.replaceState(null, "", location.pathname)
  }, [token])
  async function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    try {
      const { data } = await api.post(token ? "/auth/reset" : "/auth/forgot", { ...body, token })
      setMessage(data.message)
    } catch (error) {
      toast.error(error.response?.data?.message || "Please try again later")
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="min-h-screen bg-blue-50 flex items-center justify-center p-5">
      <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md">
        <div className="bg-blue-100 text-blue-700 p-4 rounded-2xl w-fit mx-auto">
          <KeyRound size={32} />
        </div>

        <h1 className="text-2xl font-bold text-center mt-5">
          {token ? "Reset your password" : "Forgot password?"}
        </h1>

        <p className="text-slate-500 text-center text-sm mt-3">
          {message ||
            (token
              ? "Use 12 or more characters, up to 72 bytes."
              : "Enter your registered email address.")}
        </p>

        {!message && (
          <form onSubmit={submit}>
            {token ? (
              ["password", "confirmation"].map((name) => (
                <label key={name} className="mt-4 block">
                  {name === "password" ? "New password" : "Confirm password"}
                  <input
                    className="w-full rounded-xl border p-3"
                    type="password"
                    name={name}
                    autoComplete="new-password"
                    minLength={12}
                    required
                  />
                </label>
              ))
            ) : (
              <input
                name="email"
                type="email"
                aria-label="Registered email address"
                placeholder="Enter email address"
                className="w-full border border-slate-200 rounded-xl p-3.5 mt-6 focus:border-blue-500"
                required
              />
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white rounded-xl py-3.5 mt-5 font-semibold"
            >
              {token ? "Reset password" : "Request reset"}
            </button>
          </form>
        )}

        <Link to="/" className="block text-center text-blue-700 mt-5 text-sm font-semibold">
          Back to Login
        </Link>
      </div>
    </div>
  )
}

export default ForgotPassword
