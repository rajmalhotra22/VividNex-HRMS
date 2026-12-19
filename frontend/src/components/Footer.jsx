function Footer() {
  return (
    <footer className="bg-[#002B5B] text-white">

      <div className="px-6 md:px-16 py-5">

        <div className="flex flex-wrap justify-between gap-5 items-center">

          <div className="flex flex-wrap gap-5 text-sm">

            <span>About Us</span>
            <span>Contact Us</span>
            <span>Privacy Policy</span>
            <span>Terms & Conditions</span>
            <span>HR Helpdesk</span>

          </div>

          <div className="text-xs bg-white/10 px-4 py-2 rounded-full">
            Human Resources Department
          </div>

        </div>

        <div className="border-t border-white/20 mt-5 pt-4 flex flex-wrap justify-between gap-3 text-xs text-blue-200">

          <p>
            VividNex | Inspiring Digital Excellence
          </p>

          <p>
            © {new Date().getFullYear()} VividNex. All Rights Reserved.
          </p>

        </div>

      </div>

    </footer>
  )
}

export default Footer