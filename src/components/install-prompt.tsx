"use client"

import { useEffect, useState } from "react"
import { Download, X } from "lucide-react"

type InstallEvent = Event & { prompt: () => Promise<void> }

/** Offers to put Kredo on the home screen. Android and computers install in one tap, iPhone needs two steps. */
export function InstallPrompt() {
  const [mode, setMode] = useState<null | "button" | "ios">(null)
  const [event, setEvent] = useState<InstallEvent | null>(null)

  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => {})
    const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone
    let dismissed = false
    try { dismissed = localStorage.getItem("kredo-install") === "no" } catch {}
    if (installed || dismissed) return
    const ready = (e: Event) => {
      e.preventDefault()
      setEvent(e as InstallEvent)
      setMode("button")
    }
    window.addEventListener("beforeinstallprompt", ready)
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    const timer = ios ? setTimeout(() => setMode("ios"), 2500) : undefined
    return () => {
      window.removeEventListener("beforeinstallprompt", ready)
      clearTimeout(timer)
    }
  }, [])

  const close = () => {
    try { localStorage.setItem("kredo-install", "no") } catch {}
    setMode(null)
  }

  if (!mode) return null
  return (
    <div className="no-print fixed inset-x-3 bottom-[92px] z-[46] flex items-center gap-3 rounded-2xl border border-white/10 bg-[#141518] p-3 shadow-2xl md:bottom-4 md:left-auto md:right-4 md:w-96">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon-192.png" alt="" className="h-11 w-11 shrink-0 rounded-xl" />
      <p className="min-w-0 flex-1 text-xs leading-5 text-white/70">
        <span className="block text-sm font-bold text-white">Install Kredo</span>
        {mode === "ios" ? "Tap the Share button, then Add to Home Screen." : "Open it from your home screen like any app."}
      </p>
      {mode === "button" && (
        <button type="button" onClick={async () => { await event?.prompt(); close() }} className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#2F5BFF] px-4 text-sm font-semibold text-white">
          <Download className="h-4 w-4" /> Install
        </button>
      )}
      <button type="button" onClick={close} aria-label="Not now" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/60"><X className="h-4 w-4" /></button>
    </div>
  )
}
