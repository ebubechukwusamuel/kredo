"use client"

import { useEffect, useState } from "react"
import { removeDevice, saveDevice, setReminders } from "@/app/actions/payments"

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY

const toBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))

export function AlertSettings({ remindersOn }: { remindersOn: boolean }) {
  const [reminders, setOn] = useState(remindersOn)
  const [state, setState] = useState<"checking" | "off" | "on" | "unsupported">("checking")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const check = async () => {
      if (!PUBLIC_KEY || !("serviceWorker" in navigator) || !("PushManager" in window)) return setState("unsupported")
      const worker = await navigator.serviceWorker.register("/sw.js")
      setState((await worker.pushManager.getSubscription()) ? "on" : "off")
    }
    check().catch(() => setState("unsupported"))
  }, [])

  async function toggle() {
    setBusy(true)
    setMessage("")
    try {
      await navigator.serviceWorker.register("/sw.js")
      const worker = await navigator.serviceWorker.ready
      const current = await worker.pushManager.getSubscription()
      if (state === "on") {
        if (current) {
          await removeDevice(current.endpoint)
          await current.unsubscribe()
        }
        setState("off")
      } else if ((await Notification.requestPermission()) !== "granted") {
        setMessage("Your browser blocked notifications. Allow them for this site, then try again.")
      } else {
        const sub = current ?? (await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(PUBLIC_KEY!) }))
        const saved = await saveDevice(sub.toJSON())
        if (saved.ok) setState("on")
        else setMessage("This browser is not supported.")
      }
    } catch {
      setMessage("That did not work. Please try again.")
    }
    setBusy(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-52">
          <p className="text-sm font-semibold text-white">Phone notifications</p>
          <p className="text-xs text-white/45">
            {state === "unsupported"
              ? "On iPhone, first tap Share, then Add to Home Screen, and open Kredo from that icon."
              : "Get told on this device when a client reports a payment or sends a request."}
          </p>
        </div>
        {(state === "on" || state === "off") && (
          <button type="button" disabled={busy} onClick={toggle} className={`h-11 rounded-full px-5 text-sm font-semibold disabled:opacity-60 ${state === "on" ? "bg-white/10 text-white" : "bg-[#2F5BFF] text-white"}`}>
            {state === "on" ? "Turn off" : "Turn on"}
          </button>
        )}
        {message && <p role="alert" className="w-full text-sm text-amber-300">{message}</p>}
      </div>
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={reminders} onChange={(e) => { setOn(e.target.checked); setReminders(e.target.checked) }} className="mt-0.5 h-5 w-5 accent-[#2F5BFF]" />
        <span className="text-sm font-semibold text-white">
          Remind clients about money owed
          <span className="block text-xs font-normal text-white/45">By email: 3 days before the due date, on the day, 3 days late, then weekly for up to 4 weeks. Only invoices with a due date.</span>
        </span>
      </label>
    </div>
  )
}
