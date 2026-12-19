import { useState, useEffect } from "react"
import { Link, useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import api from "../services/api"

import {
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  RotateCcw,
  FolderOpen
} from "lucide-react"

import Captcha from "./Captcha"

function generateCaptcha() {
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

  let result = ""

  for (let i = 0; i < 6; i++) {
    result += characters[
      Math.floor(Math.random() * characters.length)
    ]
  }

  return result
}

function LoginForm() {
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [employeeId, setEmployeeId] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [local,setLocal] = useState(false)
  const [generation,nextChallenge]=useState(0)
  const [captcha,setCaptcha]=useState(null)
  const federated = captcha?.pending && !local
  useEffect(()=>{
    const controller=new AbortController()
    api.get("/auth/challenge",{signal:controller.signal}).then(({data})=>{
      if(!controller.signal.aborted)setCaptcha(data.enabled?data:{...data,code:generateCaptcha()})
    }).catch(()=>{
      if(!controller.signal.aborted)toast.error("Refresh the security code to retry")
    })
    return ()=>controller.abort()
  },[generation])
  const [captchaInput, setCaptchaInput] = useState("")
  const [factor,askFactor]=useState(false)
  const [expired,renew]=useState(false)
  const [remember, setRemember] = useState(false)

  function refreshCaptcha() {
    setCaptcha(null)
    nextChallenge(n=>n+1)
    setCaptchaInput("")
  }

  function clearForm() {
    askFactor(false)
    renew(false)
    setEmployeeId("")
    setPassword("")
    setRemember(false)
    setShowPassword(false)
    refreshCaptcha()
  }

  async function handleLogin(e) {
    e.preventDefault()

    if (loading) return

    if (!federated && (!employeeId.trim() || !password)) {
      toast.error("Please enter your login details")
      return
    }

    if (!captcha) return toast.error("Refresh the security code")
    if (!captcha.enabled && captchaInput.trim().toUpperCase() !== captcha.code) {
      toast.error("Incorrect CAPTCHA")
      refreshCaptcha()
      return
    }

    try {
      setLoading(true)

      const fields=new FormData(e.currentTarget)
      const response = await api.post("/auth/login", {
        ...(federated ? {federated:true} : {employeeId: employeeId.trim().toUpperCase(),password}),
        ...(factor&&{code:fields.get("code")}),
        ...(expired&&{newPassword:fields.get("newPassword"),confirmation:fields.get("confirmation")}),
        ...(captcha.enabled && {challengeId:captcha.id,captcha:captchaInput.trim()}),
        remember
      })

      toast.success(
        response.data.message || "Login Successful"
      )

      navigate("/dashboard", { replace: true })

    } catch (error) {
      if(error.response?.data?.factor)askFactor(true)
      if(error.response?.data?.expired)renew(true)
      toast.error(
        error.response?.data?.message ||
        "Unable to connect to server"
      )

      refreshCaptcha()

    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">

      {/* Login Header */}

      <div className="bg-[#102b51] px-7 py-5 flex items-center gap-3 text-white">

        <ShieldCheck size={26} />

        <h2 className="text-xl font-semibold">
          Employee Login
        </h2>

      </div>

      {/* Login Form */}

      <form
        onSubmit={handleLogin}
        className="p-5 md:p-7"
      >

        <h3 className="text-2xl font-bold text-slate-800">
          Welcome back
        </h3>

        <p className="text-sm text-slate-500 mt-1 mb-6">
          Sign in to access your employee account.
        </p>

        {window.location.search.includes("sso=failed") && <p role="alert">Single sign-on failed. Retry or contact HR.</p>}
        {federated ? <div className="mb-4">
          <p>Identity verified. Complete the security check to sign in.</p>
          <button type="button" className="text-blue-700 underline" onClick={()=>{setLocal(true);clearForm()}}>Use password instead</button>
        </div> : <>
          {captcha?.providers?.map(provider=><a key={provider} className="block mb-3 rounded-xl border p-3 text-center text-blue-800" href={api.defaults.baseURL+"/auth/sso/"+provider}>
          Continue with {provider==="GOOGLE"?"Google Workspace":"Microsoft Entra"}</a>)}
        {/* Employee ID */}

        <label
          htmlFor="employeeId"
          className="text-sm font-semibold text-slate-700"
        >
          Employee ID or email
        </label>

        <div className="relative mt-2 mb-5">

          <User
            size={19}
            className="absolute left-4 top-4 text-slate-400"
          />

          <input
            id="employeeId"
            name="employeeId"
            type="text"
            autoComplete="username"
            placeholder="Employee ID or email"
            value={employeeId}
            onChange={(e) =>
              setEmployeeId(e.target.value)
            }
            className="w-full border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
            required
          />

        </div>

        {/* Password */}

        <label
          htmlFor="password"
          className="text-sm font-semibold text-slate-700"
        >
          Password
        </label>

        <div className="relative mt-2 mb-5">

          <Lock
            size={19}
            className="absolute left-4 top-4 text-slate-400"
          />

          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
            className="w-full border border-slate-200 rounded-xl px-11 py-3.5 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
            required
          />

          <button
            type="button"
            aria-label={
              showPassword
                ? "Hide password"
                : "Show password"
            }
            onClick={() =>
              setShowPassword(!showPassword)
            }
            className="absolute right-4 top-4 text-slate-400 hover:text-blue-600"
          >

            {showPassword ? (
              <EyeOff size={20} />
            ) : (
              <Eye size={20} />
            )}

          </button>

        </div>

        </>}
        {factor && <label className="block my-3 text-sm text-slate-700">Authenticator or recovery code
          <input name="code" autoComplete="one-time-code" className="w-full border rounded-xl p-3" required maxLength={32}/>
        </label>}
        {expired && <div className="space-y-3 my-4 text-slate-700">
          <label>New password<input name="newPassword" autoComplete="new-password" type="password" minLength={12} className="w-full border rounded-xl p-3" required/></label>
          <label>Confirm new password<input name="confirmation" autoComplete="new-password" type="password" minLength={12} className="w-full border rounded-xl p-3" required/></label>
        </div>}
        {/* CAPTCHA */}

        <label
          htmlFor="captcha"
          className="block text-sm font-semibold text-slate-700 mb-2"
        >
          Security Code
        </label>

        <Captcha
          captcha={captcha}
          refreshCaptcha={refreshCaptcha}
        />

        <input
          id="captcha"
          name="captcha"
          type="text"
          autoComplete="off"
          placeholder="Enter security code"
          value={captchaInput}
          maxLength={6}
          onChange={(e) =>
            setCaptchaInput(e.target.value.toUpperCase())
          }
          className="w-full border border-slate-200 rounded-xl px-4 py-3 mt-3 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
          required
        />

        {/* Remember Me & Forgot Password */}

        <div className="flex flex-wrap gap-3 items-center justify-between my-5 text-sm">

          <label className="flex items-center gap-2 text-slate-600 cursor-pointer">

            <input
              type="checkbox"
              checked={remember}
              onChange={(e) =>
                setRemember(e.target.checked)
              }
              className="accent-blue-700 w-4 h-4"
            />

            Remember me

          </label>

          <Link
            to="/forgot-password"
            className="text-blue-700 font-semibold hover:underline"
          >
            Forgot Password?
          </Link>

        </div>

        {/* Clear & Login Buttons */}

        <div className="flex gap-3">

          <button
            type="button"
            onClick={clearForm}
            disabled={loading}
            className="flex items-center justify-center gap-2 px-5 py-3.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >

            <RotateCcw size={17} />

            Clear

          </button>

          <button
            type="submit"
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 bg-[#0052B4] hover:bg-[#102b51] text-white font-semibold rounded-xl py-3.5 shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
          >

            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>

                Signing in...
              </>
            ) : (
              <>
                <LogIn size={19} />

                Login
              </>
            )}

          </button>

        </div>

        {/* Employee E-Service Folder */}

        <div className="border-t border-slate-100 mt-6 pt-5">

          <button
            type="button"
            onClick={() =>
              toast("Please sign in to access documents")
            }
            className="flex items-center justify-center gap-2 text-blue-700 mx-auto text-sm font-medium hover:underline"
          >

            <FolderOpen size={18} />

            Employee E-Service Folder

          </button>

        </div>

      </form>

    </div>
  )
}

export default LoginForm