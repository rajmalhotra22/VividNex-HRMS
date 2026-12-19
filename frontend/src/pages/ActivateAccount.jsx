import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import toast from "react-hot-toast"

import {
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  KeyRound,
  Mail,
  RefreshCw
} from "lucide-react"

import api from "../services/api"

function ActivateAccount() {
  const [token] = useState(
    () => window.location.hash.slice(1)
  )

  const [otp, setOtp] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  const [success, setSuccess] = useState(false)
  const [employeeId, setEmployeeId] = useState("")
  const [otpError, setOtpError] = useState("")

  // Resend OTP countdown

  useEffect(() => {
    if (cooldown <= 0) return

    const timer = setTimeout(() => {
      setCooldown((previous) => Math.max(0, previous - 1))
    }, 1000)

    return () => clearTimeout(timer)
  }, [cooldown])

  // Password strength rules

  const passwordRules = [
    {
      label: "At least 12 characters",
      valid: password.length >= 12
    },
    {
      label: "Uppercase letter",
      valid: /[A-Z]/.test(password)
    },
    {
      label: "Lowercase letter",
      valid: /[a-z]/.test(password)
    },
    {
      label: "Number",
      valid: /[0-9]/.test(password)
    },
    {
      label: "Special character",
      valid: /[^a-zA-Z0-9]/.test(password)
    }
  ]

  const strength = passwordRules.filter(
    (rule) => rule.valid
  ).length

  // Resend OTP

  async function handleResendOtp() {
    if (resending || loading || cooldown > 0) return

    try {
      setResending(true)
      setOtpError("")

      const response = await api.post(
        "/account/resend-otp",
        { token }
      )

      if (response.data.emailSent !== true) {
        toast.error("OTP delivery was not confirmed. Please try again later.")
        return
      }
      setOtp("")
      setCooldown(response.data.resendAfter || 60)

      toast.success(
        response.data.message ||
        "New OTP sent successfully"
      )

    } catch (error) {
      const data = error.response?.data

      if (error.response?.status === 429) {
        const retryAfter = Number(
          data?.retryAfter ||
          error.response?.headers?.["retry-after"] ||
          60
        )

        setCooldown(
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.ceil(retryAfter)
            : 60
        )
      }

      toast.error(
        data?.message ||
        "Unable to resend OTP"
      )

    } finally {
      setResending(false)
    }
  }

  // Verify OTP and activate account

  async function handleSubmit(e) {
    e.preventDefault()

    if (loading || resending) return

    setOtpError("")

    if (!/^\d{6}$/.test(otp)) {
      setOtpError("Please enter a valid 6-digit OTP")
      return
    }

    if (password.length < 12) {
      toast.error("Minimum 12 characters required")
      return
    }

    if (new TextEncoder().encode(password).length > 72) {
      toast.error("Password exceeds maximum length")
      return
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match")
      return
    }

    try {
      setLoading(true)

      const response = await api.post(
        "/account/activate",
        {
          token,
          otp,
          password,
          confirmPassword
        }
      )

      setEmployeeId(response.data.employeeId)
      setOtp("")
      setPassword("")
      setConfirmPassword("")
      setSuccess(true)

      window.history.replaceState(
        null,
        "",
        window.location.pathname
      )

      toast.success(response.data.message)

    } catch (error) {
      const data = error.response?.data

      const message =
        data?.message ||
        "Unable to activate account"

      if (/otp/i.test(message)) {
        const remaining = data?.attemptsRemaining

        setOtpError(
          typeof remaining === "number"
            ? `${message}. Attempts remaining: ${remaining}`
            : message
        )
      }

      toast.error(message)

    } finally {
      setLoading(false)
    }
  }

  // Invalid activation link screen

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return (
      <div className="min-h-screen bg-slate-100 flex justify-center items-center p-5">

        <div className="bg-white p-10 rounded-3xl shadow-xl max-w-md text-center">

          <AlertCircle
            size={65}
            className="text-red-500 mx-auto"
          />

          <h1 className="text-2xl font-bold mt-5">
            Invalid Activation Link
          </h1>

          <p className="text-slate-500 mt-4">
            Please contact your HR department for
            a valid activation link.
          </p>

          <Link
            to="/"
            className="block mt-6 text-blue-600 font-semibold"
          >
            Back to Login
          </Link>

        </div>
      </div>
    )
  }

  // Successful activation screen

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-5">

        <div className="bg-white rounded-3xl shadow-xl max-w-md w-full p-10 text-center">

          <div className="w-24 h-24 rounded-full bg-green-100 mx-auto flex items-center justify-center">

            <CheckCircle2
              size={55}
              className="text-green-600"
            />

          </div>

          <h1 className="text-2xl font-bold mt-6">
            Account Activated!
          </h1>

          <p className="text-slate-500 mt-3">
            Your VividNex account is ready.
          </p>

          <div className="bg-blue-50 p-5 rounded-2xl mt-6">

            <p className="text-sm text-slate-500">
              Your Employee ID
            </p>

            <h2 className="font-bold text-3xl text-blue-700 mt-2">
              {employeeId}
            </h2>

          </div>

          <Link
            to="/"
            className="mt-7 flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3.5 font-semibold"
          >
            Continue to Login

            <ArrowRight size={20} />
          </Link>

        </div>
      </div>
    )
  }

  // Main activation page

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EFF6FF] via-white to-[#DBEAFE] flex items-center justify-center p-5">

      <div className="bg-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-md border border-slate-100">

        {/* Header */}

        <div className="relative overflow-hidden bg-gradient-to-r from-[#002B5B] to-[#0052B4] p-8 text-white text-center">

          <div className="absolute -top-20 -right-20 w-52 h-52 bg-white/10 rounded-full" />

          <img
            src="/vividnex-logo.jpeg"
            alt="VividNex"
            className="w-20 h-20 object-contain rounded-2xl mx-auto relative"
          />

          <h1 className="text-2xl font-bold mt-4">
            Welcome to VividNex
          </h1>

          <p className="text-blue-100 text-sm mt-2">
            Employee Account Activation
          </p>

        </div>

        {/* Activation Form */}

        <form
          onSubmit={handleSubmit}
          className="p-8"
        >

          {/* OTP Section */}

          <div className="flex items-center gap-3 mb-5">

            <div className="bg-blue-100 rounded-xl p-3">

              <Mail
                size={25}
                className="text-blue-600"
              />

            </div>

            <div>

              <h2 className="text-xl font-bold">
                Verify Your Email
              </h2>

              <p className="text-xs text-slate-400 mt-1">
                Enter the OTP sent to your registered email
              </p>

            </div>

          </div>

          <label
            htmlFor="activationOtp"
            className="text-sm font-semibold"
          >
            Enter 6-digit OTP
          </label>

          <input
            id="activationOtp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp}
            maxLength={6}
            pattern="[0-9]{6}"
            disabled={loading || resending}
            onChange={(e) => {
              setOtp(
                e.target.value
                  .replace(/\D/g, "")
                  .slice(0, 6)
              )

              setOtpError("")
            }}
            placeholder="000000"
            aria-invalid={Boolean(otpError)}
            aria-describedby="otpHelp"
            className={`w-full mt-2 border rounded-xl py-4 px-4 text-center text-3xl font-bold tracking-[0.5em] focus:ring-2 focus:ring-blue-100 ${
              otpError
                ? "border-red-500"
                : "border-slate-200"
            }`}
            required
          />

          <p
            id="otpHelp"
            className="text-xs text-slate-500 mt-2 text-center"
          >
            OTP is valid for 5 minutes.
          </p>

          {otpError && (
            <div
              role="alert"
              className="flex items-center gap-2 text-red-600 text-xs mt-3"
            >
              <AlertCircle size={16} />
              {otpError}
            </div>
          )}

          {/* Resend OTP */}

          <div className="text-center mt-4 mb-7">

            <p className="text-xs text-slate-500 mb-2">
              Didn't receive the OTP?
            </p>

            <button
              type="button"
              onClick={handleResendOtp}
              disabled={
                cooldown > 0 ||
                resending ||
                loading
              }
              className="inline-flex items-center justify-center gap-2 text-sm text-blue-600 font-semibold disabled:text-slate-400 disabled:cursor-not-allowed"
            >

              <RefreshCw
                size={16}
                className={resending ? "animate-spin" : ""}
              />

              {resending
                ? "Sending OTP..."
                : cooldown > 0
                  ? `Resend OTP in ${Math.floor(cooldown / 60)}:${String(cooldown % 60).padStart(2, "0")}`
                  : "Resend OTP"}

            </button>

          </div>

          <hr className="border-slate-100 mb-6" />

          {/* Password Section */}

          <div className="flex items-center gap-3 mb-6">

            <div className="bg-blue-100 rounded-xl p-3">

              <KeyRound
                size={25}
                className="text-blue-600"
              />

            </div>

            <div>

              <h2 className="text-xl font-bold">
                Set Your Password
              </h2>

              <p className="text-xs text-slate-400 mt-1">
                Create a password for your account
              </p>

            </div>

          </div>

          {/* New Password */}

          <label
            htmlFor="newPassword"
            className="text-sm font-semibold"
          >
            New Password
          </label>

          <div className="relative mt-2">

            <Lock
              size={19}
              className="absolute left-4 top-4 text-slate-400"
            />

            <input
              id="newPassword"
              type={showPassword ? "text" : "password"}
              value={password}
              autoComplete="new-password"
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full border border-slate-200 rounded-xl px-12 py-3.5 focus:ring-2 focus:ring-blue-100"
              minLength={12}
              required
            />

            <button
              type="button"
              aria-label="Toggle password visibility"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-4 text-slate-400"
            >

              {showPassword
                ? <EyeOff size={20} />
                : <Eye size={20} />}

            </button>

          </div>

          {/* Password Strength Indicator */}

          <div className="flex gap-2 mt-4">

            {[1, 2, 3, 4, 5].map((item) => (

              <div
                key={item}
                className={`h-1.5 flex-1 rounded-full ${
                  strength >= item
                    ? strength <= 2
                      ? "bg-red-500"
                      : strength <= 4
                        ? "bg-amber-500"
                        : "bg-green-500"
                    : "bg-slate-100"
                }`}
              />

            ))}

          </div>

          <div className="mt-4 mb-6 space-y-2">

            {passwordRules.map((rule) => (

              <div
                key={rule.label}
                className={`flex items-center gap-2 text-xs ${
                  rule.valid
                    ? "text-green-600"
                    : "text-slate-400"
                }`}
              >

                <CheckCircle2 size={14} />

                {rule.label}

              </div>

            ))}

          </div>

          {/* Confirm Password */}

          <label
            htmlFor="confirmPassword"
            className="text-sm font-semibold"
          >
            Confirm Password
          </label>

          <div className="relative mt-2">

            <Lock
              size={19}
              className="absolute left-4 top-4 text-slate-400"
            />

            <input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              autoComplete="new-password"
              onChange={(e) =>
                setConfirmPassword(e.target.value)
              }
              placeholder="Confirm your password"
              className="w-full border border-slate-200 rounded-xl px-12 py-3.5 focus:ring-2 focus:ring-blue-100"
              required
            />

            <button
              type="button"
              aria-label="Toggle confirm password visibility"
              onClick={() =>
                setShowConfirmPassword(!showConfirmPassword)
              }
              className="absolute right-4 top-4 text-slate-400"
            >

              {showConfirmPassword
                ? <EyeOff size={20} />
                : <Eye size={20} />}

            </button>

          </div>

          {confirmPassword && (

            <p className={`mt-2 text-xs ${
              password === confirmPassword
                ? "text-green-600"
                : "text-red-500"
            }`}>

              {password === confirmPassword
                ? "Passwords match"
                : "Passwords do not match"}

            </p>

          )}

          {/* Activate Account Button */}

          <button
            type="submit"
            disabled={
              loading ||
              resending ||
              otp.length !== 6
            }
            className="w-full flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3.5 mt-7 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >

            <ShieldCheck size={20} />

            {loading
              ? "Verifying & Activating..."
              : "Verify OTP & Activate Account"}

          </button>

          <Link
            to="/"
            className="block text-center text-sm text-blue-600 font-semibold mt-5"
          >
            Back to Login
          </Link>

        </form>

      </div>

    </div>
  )
}

export default ActivateAccount