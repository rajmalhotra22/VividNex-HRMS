import { lazy, Suspense } from "react"
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom"

import { Toaster } from "react-hot-toast"

import Login from "./pages/Login"
import ForgotPassword from "./pages/ForgotPassword"
import ActivateAccount from "./pages/ActivateAccount"

import LockerReturn from "./pages/LockerReturn"
const Dashboard = lazy(() => import("./pages/dashboard"))
const CertificateVerification = lazy(() => import("./pages/CertificateVerification"))

function App() {

  return (

    <BrowserRouter>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,

          style: {
            borderRadius: "12px",
            background: "#ffffff",
            color: "#1e293b",
            padding: "16px",
            fontSize: "14px"
          },

          success: {
            iconTheme: {
              primary: "#16a34a",
              secondary: "#ffffff"
            }
          },

          error: {
            iconTheme: {
              primary: "#dc2626",
              secondary: "#ffffff"
            }
          }
        }}
      />

      <Routes>
        <Route path="/locker-return" element={<LockerReturn />} />

        <Route
          path="/"
          element={<Login />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/activate"
          element={<ActivateAccount />}
        />

        <Route
          path="/verify-certificate/:token"
          element={
            <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Verifying certificate…</div>}>
              <CertificateVerification />
            </Suspense>
          }
        />

        <Route
          path="/dashboard"
          element={
            <Suspense
              fallback={
                <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
                  Loading dashboard...
                </div>
              }
            >
              <Dashboard />
            </Suspense>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>

    </BrowserRouter>

  )
}

export default App