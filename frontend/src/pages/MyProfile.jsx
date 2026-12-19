import { useState } from "react"

import {
  Camera,
  Trash2,
  Save,
  Pencil,
  UserRound,
  BriefcaseBusiness
} from "lucide-react"

import toast from "react-hot-toast"

import api from "../services/api"

import EmployeeIDCard from "../components/employees/EmployeeIDCard"

function MyProfile({
  user,
  setUser,
  darkMode
}) {

  const [editing, setEditing] = useState(false)

  const [loading, setLoading] = useState(false)

  const [uploading, setUploading] = useState(false)

  const [form, setForm] = useState({
    phone: user.phone || "",
    address: user.address || "",
    emergencyContact: user.emergencyContact || ""
  })

  const cardClass = `
    rounded-3xl border shadow-sm
    ${darkMode
      ? "bg-[#152238] border-slate-700 text-white"
      : "bg-white border-slate-100 text-slate-800"
    }
  `

  const inputClass = `
    w-full border px-4 py-3 rounded-xl
    text-sm mt-2 focus:border-blue-500
    ${darkMode
      ? "bg-slate-800 border-slate-600 text-white"
      : "bg-slate-50 border-slate-200 text-slate-800"
    }
  `

  async function handlePhoto(e) {

    const file = e.target.files?.[0]

    if (!file) return

    if (file.size > 2 * 1024 * 1024) {

      toast.error("Maximum image size is 2 MB")

      e.target.value = ""

      return
    }

    const formData = new FormData()

    formData.append("photo", file)

    try {

      setUploading(true)

      const response = await api.post(
        "/profile/photo",
        formData
      )

      setUser(response.data.user)

      toast.success("Profile photo uploaded")

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Photo upload failed"
      )

    } finally {

      setUploading(false)

      e.target.value = ""

    }
  }

  async function removePhoto() {

    if (!window.confirm("Remove your profile photo?")) {
      return
    }

    try {

      setUploading(true)

      const response = await api.delete(
        "/profile/photo"
      )

      setUser(response.data.user)

      toast.success("Profile photo removed")

    } catch {

      toast.error("Unable to remove photo")

    } finally {

      setUploading(false)

    }
  }

  async function saveProfile(e) {

    e.preventDefault()

    try {

      setLoading(true)

      const response = await api.put(
        "/profile",
        form
      )

      setUser(response.data.user)

      setEditing(false)

      toast.success("Profile updated successfully")

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
        "Unable to update profile"
      )

    } finally {

      setLoading(false)

    }
  }

  const personalDetails = [
    ["Full Name", user.name],
    ["Employee ID", user.employeeId],
    ["Email Address", user.email],
    ["Gender", user.gender],
    [
      "Date of Birth",
      user.dateOfBirth
        ? new Date(user.dateOfBirth)
            .toLocaleDateString("en-IN")
        : ""
    ],
    ["Account Role", user.role]
  ]

  const employmentDetails = [
    ["Department", user.department],
    ["Designation", user.designation],
    ["Employment Type", user.employmentType],
    [
      "Joining Date",
      user.joiningDate
        ? new Date(user.joiningDate)
            .toLocaleDateString("en-IN")
        : ""
    ]
  ]

  return (

    <div className="space-y-6">

      {/* Profile Banner */}

      <div className={cardClass}>

        <div className="relative overflow-hidden h-36 rounded-t-3xl bg-gradient-to-r from-[#002B5B] via-[#1559C7] to-[#60A5FA]">

          <div className="absolute -right-20 -top-40 w-96 h-96 border-[50px] border-white/10 rounded-full" />

          <div className="absolute right-60 top-14 w-48 h-48 border-[30px] border-white/10 rounded-full" />

        </div>

        <div className="px-7 pb-7">

          <div className="flex flex-wrap gap-6 items-end">

            <div className="relative -mt-16">

              {user.profilePhoto ? (

                <img
                  src={user.profilePhoto}
                  alt={user.name}
                  className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-lg"
                />

              ) : (

                <div className="w-32 h-32 bg-blue-100 rounded-full flex items-center justify-center text-5xl font-bold text-blue-700 border-4 border-white shadow-lg">

                  {user.name.charAt(0)}

                </div>

              )}

              <label className="absolute right-0 bottom-1 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 cursor-pointer border-2 border-white">

                <Camera size={19} />

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhoto}
                  disabled={uploading || loading}
                  className="hidden"
                />

              </label>

            </div>

            <div className="flex-1">

              <h1 className="text-2xl font-bold">
                {user.name}
              </h1>

              <p className="text-slate-400 text-sm mt-1">

                {user.designation || user.role}
                {" • "}
                {user.department || "Unassigned"}

              </p>

              <p className="text-xs mt-2 text-blue-500">

                {uploading
                  ? "Uploading..."
                  : "JPG, PNG or WEBP • Maximum 2 MB"}

              </p>

            </div>

            {user.profilePhoto && (

              <button
                onClick={removePhoto}
                disabled={uploading || loading}
                className="flex gap-2 items-center bg-red-100 text-red-600 rounded-xl px-4 py-3 text-sm"
              >

                <Trash2 size={17} />

                Remove Photo

              </button>

            )}

          </div>

        </div>

      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-6">

        <div className="space-y-6">

          {/* Personal Details */}

          <div className={`${cardClass} p-7`}>

            <div className="flex gap-3 items-center mb-6">

              <UserRound
                size={23}
                className="text-blue-500"
              />

              <h2 className="text-lg font-bold">
                Personal Information
              </h2>

            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

              {personalDetails.map(([label, value]) => (

                <div key={label}>

                  <p className="text-xs text-slate-400">
                    {label}
                  </p>

                  <p className="font-semibold text-sm mt-2 break-words">
                    {value || "Not provided"}
                  </p>

                </div>

              ))}

            </div>

          </div>

          {/* Employment Details */}

          <div className={`${cardClass} p-7`}>

            <div className="flex gap-3 items-center mb-6">

              <BriefcaseBusiness
                size={23}
                className="text-blue-500"
              />

              <h2 className="text-lg font-bold">
                Employment Details
              </h2>

            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

              {employmentDetails.map(([label, value]) => (

                <div key={label}>

                  <p className="text-xs text-slate-400">
                    {label}
                  </p>

                  <p className="font-semibold text-sm mt-2">
                    {value || "Not assigned"}
                  </p>

                </div>

              ))}

            </div>

          </div>

          {/* Contact Details */}

          <form
            onSubmit={saveProfile}
            className={`${cardClass} p-7`}
          >

            <div className="flex flex-wrap justify-between items-center mb-6 gap-3">

              <h2 className="text-lg font-bold">
                Contact Information
              </h2>

              {!editing && (

                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-2 bg-blue-100 text-blue-600 px-4 py-2 rounded-xl text-sm"
                >

                  <Pencil size={16} />
                  Edit Details

                </button>

              )}

            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              <label className="text-sm">

                Phone Number

                <input
                  type="tel"
                  disabled={!editing}
                  value={form.phone}
                  maxLength={10}
                  pattern="[0-9]{10}"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      phone: e.target.value
                    })
                  }
                  className={inputClass}
                  placeholder="Phone Number"
                />

              </label>

              <label className="text-sm">

                Emergency Contact

                <input
                  type="tel"
                  disabled={!editing}
                  value={form.emergencyContact}
                  maxLength={10}
                  pattern="[0-9]{10}"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      emergencyContact: e.target.value
                    })
                  }
                  className={inputClass}
                  placeholder="Emergency Contact"
                />

              </label>

            </div>

            <label className="block text-sm mt-5">

              Address

              <textarea
                rows={3}
                disabled={!editing}
                value={form.address}
                maxLength={500}
                onChange={(e) =>
                  setForm({
                    ...form,
                    address: e.target.value
                  })
                }
                className={inputClass}
                placeholder="Residential Address"
              />

            </label>

            {editing && (

              <div className="flex justify-end gap-3 mt-5">

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {

                    setForm({
                      phone: user.phone || "",
                      address: user.address || "",
                      emergencyContact:
                        user.emergencyContact || ""
                    })

                    setEditing(false)
                  }}
                  className="px-5 py-3 border border-slate-300 rounded-xl"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={loading || uploading}
                  className="flex gap-2 items-center bg-blue-600 text-white rounded-xl px-5 py-3"
                >

                  <Save size={18} />

                  {loading ? "Saving..." : "Save Changes"}

                </button>

              </div>

            )}

          </form>

        </div>

        {/* ID Card */}

        <div className={`${cardClass} p-6 h-fit`}>

          <h2 className="font-bold text-lg mb-6">
            My Employee ID Card
          </h2>

          <EmployeeIDCard user={user} />

        </div>

      </div>

    </div>

  )
}

export default MyProfile