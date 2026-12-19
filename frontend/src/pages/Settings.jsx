import FactorSettings from "../components/FactorSettings"
import InstallSettings from "../components/InstallSettings"
import {useData} from "../services/workspace"
import { useState } from "react"
import { useNavigate } from "react-router-dom"

import {
  LockKeyhole,
  ShieldCheck,
  Moon,
  Sun,
  Save
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../services/api"

function Settings({ darkMode, setDarkMode, admin }) {

  const navigate = useNavigate()
  const {data: history}=useData("/auth/history")

  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  })

  function handleChange(e) {

    setForm({
      ...form,
      [e.target.name]: e.target.value
    })

  }

  async function changePassword(e) {

    e.preventDefault()

    if (form.newPassword.length < 12) {
      toast.error("Minimum 12 characters required")
      return
    }

    if (form.newPassword !== form.confirmPassword) {
      toast.error("Passwords do not match")
      return
    }

    try {

      setLoading(true)

      const response = await api.put(
        "/profile/change-password",
        form
      )

      toast.success(response.data.message)

      navigate("/", { replace: true })

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to change password"
      )

    } finally {

      setLoading(false)

    }
  }

  const cardClass = `
    rounded-3xl border shadow-sm p-7
    ${darkMode
      ? "bg-[#152238] border-slate-700 text-white"
      : "bg-white border-slate-100 text-slate-800"
    }
  `

  const inputClass = `
    w-full p-3.5 rounded-xl border mt-2
    focus:border-blue-500
    ${darkMode
      ? "bg-slate-800 border-slate-700 text-white"
      : "bg-slate-50 border-slate-200 text-slate-800"
    }
  `

  return (

    <div className="max-w-3xl space-y-6">

      <FactorSettings cardClass={cardClass}/>
      <InstallSettings admin={admin} cardClass={cardClass}/>
      <details className={cardClass}>
        <summary>Recent sign-ins</summary>
        <p>One session can be active. Sign out from the sidebar to end it.</p>
        {history?.logins.slice().reverse().map(t=><p key={t}>{new Date(t).toLocaleString()}</p>)}
      </details>
      <div className={cardClass}>

        <h2 className="font-bold text-xl mb-5">
          Appearance
        </h2>

        <div className="grid grid-cols-2 gap-5">

          <button
            onClick={() => setDarkMode(false)}
            className={`rounded-2xl border-2 p-6 flex flex-col gap-3 items-center ${
              !darkMode
                ? "border-blue-500"
                : "border-slate-500"
            }`}
          >

            <Sun size={30} className="text-orange-400" />

            Light Mode

          </button>

          <button
            onClick={() => setDarkMode(true)}
            className={`rounded-2xl border-2 p-6 flex flex-col gap-3 items-center ${
              darkMode
                ? "border-blue-500"
                : "border-slate-300"
            }`}
          >

            <Moon size={30} className="text-blue-500" />

            Dark Mode

          </button>

        </div>

      </div>

      <div className={cardClass}>

        <div className="flex gap-3 items-center mb-6">

          <LockKeyhole
            size={25}
            className="text-blue-500"
          />

          <h2 className="font-bold text-xl">
            Change Password
          </h2>

        </div>

        <form
          onSubmit={changePassword}
          className="space-y-5"
        >

          <label className="block text-sm font-medium">

            Current Password

            <input
              type="password"
              name="currentPassword"
              autoComplete="current-password"
              placeholder="Enter current password"
              value={form.currentPassword}
              onChange={handleChange}
              className={inputClass}
              required
            />

          </label>

          <label className="block text-sm font-medium">

            New Password

            <input
              type="password"
              name="newPassword"
              autoComplete="new-password"
              placeholder="Minimum 12 characters"
              value={form.newPassword}
              onChange={handleChange}
              className={inputClass}
              minLength={12}
              required
            />

          </label>

          <label className="block text-sm font-medium">

            Confirm New Password

            <input
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Confirm new password"
              value={form.confirmPassword}
              onChange={handleChange}
              className={inputClass}
              required
            />

          </label>

          <div className="flex items-center gap-3 bg-blue-100 text-blue-800 p-4 rounded-xl text-sm">

            <ShieldCheck size={22} className="shrink-0" />

            Changing your password will sign you out.

          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 rounded-xl px-6 py-3 text-white disabled:opacity-50"
          >

            <Save size={18} />

            {loading ? "Updating..." : "Update Password"}

          </button>

        </form>

      </div>

    </div>

  )
}

export default Settings