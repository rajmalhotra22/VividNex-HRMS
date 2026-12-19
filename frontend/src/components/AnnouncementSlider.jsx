import { useState, useEffect } from "react"

import {
  ChevronLeft,
  ChevronRight,
  Users,
  GraduationCap,
  CalendarDays,
  Megaphone
} from "lucide-react"

const slides = [
  {
    title: "Welcome to VividNex",
    description:
      "Your workplace, connected. Manage your attendance, leaves, payroll and more in one place.",
    icon: Users,
    background: "from-[#002B5B] to-[#0066CC]"
  },
  {
    title: "Learn. Grow. Succeed.",
    description:
      "Explore learning opportunities and develop new skills for your professional journey.",
    icon: GraduationCap,
    background: "from-[#312E81] to-[#6366F1]"
  },
  {
    title: "Plan Your Workday",
    description:
      "Stay updated with holidays, upcoming events and your work schedule.",
    icon: CalendarDays,
    background: "from-[#064E3B] to-[#059669]"
  }
]

function AnnouncementSlider() {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length)
    }, 5000)

    return () => clearInterval(timer)
  }, [])

  const slide = slides[current]
  const Icon = slide.icon

  return (
    <div
      className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${slide.background} text-white p-8 md:p-12 min-h-[390px] flex flex-col justify-between shadow-xl`}
    >

      <div className="absolute -right-24 -top-24 w-80 h-80 bg-white/10 rounded-full"></div>

      <div className="absolute -bottom-32 -left-20 w-72 h-72 bg-white/5 rounded-full"></div>

      <div className="relative">

        <div className="inline-flex items-center gap-2 bg-white/15 rounded-full px-4 py-2 text-xs font-semibold tracking-wider">

          <Megaphone size={16} />
          EMPLOYEE UPDATES

        </div>

        <Icon
          size={72}
          strokeWidth={1.3}
          className="mt-10 mb-5 text-white/90"
        />

        <h2 className="text-3xl md:text-4xl font-bold leading-tight">
          {slide.title}
        </h2>

        <p className="mt-4 text-white/85 leading-7 max-w-md">
          {slide.description}
        </p>

      </div>

      <div className="relative flex items-center justify-between mt-10">

        <div className="flex gap-2">

          {slides.map((_, index) => (
            <button
              key={index}
              aria-label={`Slide ${index + 1}`}
              onClick={() => setCurrent(index)}
              className={`h-2 rounded-full ${
                current === index
                  ? "bg-white w-8"
                  : "bg-white/40 w-2"
              }`}
            />
          ))}

        </div>

        <div className="flex gap-3">

          <button
            aria-label="Previous slide"
            onClick={() =>
              setCurrent((current - 1 + slides.length) % slides.length)
            }
            className="p-2 rounded-full bg-white/15 hover:bg-white/30"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            aria-label="Next slide"
            onClick={() =>
              setCurrent((current + 1) % slides.length)
            }
            className="p-2 rounded-full bg-white/15 hover:bg-white/30"
          >
            <ChevronRight size={20} />
          </button>

        </div>

      </div>

    </div>
  )
}

export default AnnouncementSlider