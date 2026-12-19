
import { Building2 } from "lucide-react"

function Header() {
  return (
    <header className="bg-white shadow-sm">

      <div className="h-1.5 bg-blue-600"></div>

      <div className="flex items-center justify-between px-5 md:px-16 py-4">

        <div className="flex items-center gap-4">

          <div className="bg-blue-50 p-3 rounded-2xl">
            <Building2 size={34} className="text-blue-700" />
          </div>

          <div>
            <h1 className="text-lg md:text-2xl font-bold tracking-tight text-[#003B80]">
              VividNex HRMS
            </h1>

            <p className="text-xs md:text-sm text-slate-500">
              Employee portal
            </p>
          </div>

        </div>

        <img
          src="/vividnex-logo.jpeg"
          alt="VividNex"
          className="w-14 h-14 object-contain rounded-xl"
        />

      </div>

      <div className="bg-gradient-to-r from-[#002B5B] to-[#0066CC] text-white px-5 md:px-16 py-2.5 flex justify-between items-center">

        <p className="text-sm font-medium">
          Employee Self Service Portal
        </p>

        <p className="hidden md:block text-sm">
          Inspiring Digital Excellence
        </p>

      </div>

    </header>
  )
}

export default Header