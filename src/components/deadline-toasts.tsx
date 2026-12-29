"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Timer, X } from "lucide-react"

export type Reminder = { id: string; name: string; label: string; urgent: boolean }

/** Pops up once a day in each tab to remind you what is due. */
export function DeadlineToasts({ reminders }: { reminders: Reminder[] }) {
  const [shown, setShown] = useState<Reminder[]>([])

  useEffect(() => {
    const key = "kredo-reminded"
    const today = new Date().toDateString()
    const timer = setTimeout(() => {
      try {
        if (sessionStorage.getItem(key) === today) return
        sessionStorage.setItem(key, today)
      } catch {}
      setShown(reminders)
    }, 900)
    return () => clearTimeout(timer)
  }, [reminders])

  useEffect(() => {
    if (!shown.length) return
    const timer = setTimeout(() => setShown([]), 12000)
    return () => clearTimeout(timer)
  }, [shown])

  if (!shown.length) return null
  return (
    <div role="status" className="no-print fixed inset-x-3 top-3 z-[60] space-y-2 md:left-auto md:right-4 md:w-80">
      {shown.map((r) => (
        <div key={r.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#141518] p-3 shadow-2xl">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-black ${r.urgent ? "bg-[#FFB800]" : "bg-white"}`}><Timer className="h-5 w-5" /></span>
          <Link href="/time" onClick={() => setShown([])} className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-white">{r.name}</span>
            <span className="block text-xs text-white/60">{r.label}</span>
          </Link>
          <button type="button" aria-label="Dismiss reminder" onClick={() => setShown(shown.filter((s) => s.id !== r.id))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/60"><X className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
  )
}
