"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { X } from "lucide-react"
import { laterRating } from "@/app/actions/feedback"
import { RatingForm } from "@/components/rating-form"

/** Slides up after something has gone well. Never over a form that is being filled in. */
export function RatingCard() {
  const path = usePathname()
  const [ready, setReady] = useState(false)
  const [closed, setClosed] = useState(false)
  const busy = path.endsWith("/new") || path === "/feedback" || path === "/settings"

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 3000)
    return () => clearTimeout(timer)
  }, [])

  if (!ready || closed || busy) return null
  const later = () => {
    setClosed(true)
    laterRating()
  }
  return (
    <section aria-label="Rate Kredo" className="no-print animate-fade-in fixed inset-x-3 bottom-[92px] z-[47] max-h-[70dvh] overflow-y-auto rounded-3xl border border-white/10 bg-[#141518] p-4 shadow-2xl md:bottom-4 md:left-auto md:right-4 md:w-96">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-white">How is Kredo working for you?</h2>
        <button type="button" onClick={later} aria-label="Not now" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white"><X className="h-4 w-4" /></button>
      </div>
      <RatingForm onDone={() => setClosed(true)} />
    </section>
  )
}
