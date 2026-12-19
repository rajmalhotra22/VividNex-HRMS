import Header from "../components/Header"
import Footer from "../components/Footer"
import LoginForm from "../components/LoginForm"
import AnnouncementSlider from "../components/AnnouncementSlider"

import { ShieldCheck } from "lucide-react"

function Login() {
  return (
    <div className="min-h-screen flex flex-col">

      <Header />

      <main className="flex-1 flex items-center justify-center px-5 py-6 md:px-12 bg-gradient-to-br from-[#eaf1fc] via-[#f8faff] to-[#eaf4fa]">

        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] items-center gap-10 lg:gap-16">

          <div className="order-2 lg:order-1">

            <AnnouncementSlider />

            <div className="flex items-center gap-3 mt-5 bg-white border border-blue-100 p-4 rounded-2xl">

              <ShieldCheck
                size={28}
                className="text-blue-600 shrink-0"
              />

              <p className="text-sm text-slate-500">
                Never share your password or OTP with anyone.
                Keep your employee account secure.
              </p>

            </div>

          </div>

          <div className="order-1 lg:order-2">
            <LoginForm />
          </div>

        </div>

      </main>

      <Footer />

    </div>
  )
}

export default Login