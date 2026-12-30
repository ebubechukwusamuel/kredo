"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Sparkles, LayoutDashboard, Inbox, Users, FileText, Receipt, Briefcase, Timer, LayoutTemplate, Settings, Plus, Bell, MessageSquare, Check, Link2 as LinkIcon, type LucideIcon } from "lucide-react"
import { finishTour } from "@/app/actions/tour"

type Step = { icon: LucideIcon; title: string; text: string; page?: string; target?: string }

const STEPS: Step[] = [
  { icon: Sparkles, title: "Welcome to Kredo", text: "Send proposals and invoices, get paid, and keep track of every job. Here is where everything is. It takes about a minute." },
  { icon: LayoutDashboard, title: "Dashboard", page: "/dashboard", target: "/dashboard", text: "Your work at a glance: money that has come in, money still owed, and due dates." },
  { icon: Inbox, title: "Requests", page: "/requests", target: "/requests", text: "When a client describes a job on your project link, it lands here. Next, here is where you get that link." },
  { icon: LinkIcon, title: "Your project link", page: "/settings", target: "link", text: "This is your own link. Tap Copy link, then share it on your WhatsApp status or bio. To change it, edit the name underneath and save." },
  { icon: Users, title: "Clients", page: "/clients", target: "/clients", text: "Save each client once. Their proposals, invoices and projects stay together." },
  { icon: FileText, title: "Proposals", page: "/proposals", target: "/proposals", text: "Write the scope and price, then send it. Your client opens it from the email and can save it as a PDF." },
  { icon: Receipt, title: "Invoices", page: "/invoices", target: "/invoices", text: "Bill in full, as deposit and balance, or in stages. Your client uploads proof of payment. You check your bank, confirm it, and Kredo emails the receipt." },
  { icon: Briefcase, title: "Projects", page: "/projects", target: "/projects", text: "The jobs you are working on, each with its deadline." },
  { icon: Timer, title: "Countdown", page: "/time", target: "/time", text: "The clock starts when a client's first payment is confirmed. Kredo reminds you before the deadline." },
  { icon: LayoutTemplate, title: "Templates", page: "/templates", target: "/templates", text: "Pick one design and your colour. Your proposals, invoices and receipts all use it." },
  { icon: Plus, title: "Create something new", page: "/dashboard", target: "new", text: "Start a new invoice, proposal or client from here." },
  { icon: Bell, title: "Alerts", page: "/alerts", target: "alerts", text: "Payments to confirm and new requests wait for you here." },
  { icon: MessageSquare, title: "Feedback", page: "/feedback", target: "/feedback", text: "Something confusing, broken or missing? Tell us here." },
  { icon: Settings, title: "Settings", page: "/settings", target: "/settings", text: "Add your bank details first, so clients know where to pay. Your currency, project link and phone notifications are here too." },
  { icon: Check, title: "You are ready", page: "/dashboard", text: "Start by adding your bank details, then a client, then your first invoice. You can watch this tour again from the menu." },
]

export const startTour = () => window.dispatchEvent(new Event("kredo-tour"))

type Box = { top: number; left: number; width: number; height: number }

const visible = (selector: string) =>
  [...document.querySelectorAll<HTMLElement>(selector)].find((el) => el.getBoundingClientRect().width > 0)

// Finds the button for a step. On phones, pages that are not on the bottom bar live behind the menu button.
function find(target: string) {
  const phone = window.innerWidth < 768
  // Something on the page itself rather than a navigation button
  if (target === "link") return { el: visible('[data-tour="link"]'), inMenu: false }
  if (!target.startsWith("/")) return { el: visible(`[data-tour="${target}"]`) ?? visible('[data-tour="menu"]'), inMenu: phone && target === "alerts" }
  const el = visible(phone ? `.dock a[href="${target}"]` : `.rail a.rail-item[href="${target}"]`)
  return el ? { el, inMenu: false } : { el: visible('[data-tour="menu"]'), inMenu: true }
}

/** A short guided walk through the app: opens each page and lights up its button. */
export function Tour({ autoStart, name }: { autoStart: boolean; name: string }) {
  const router = useRouter()
  const [at, setAt] = useState<number | null>(autoStart ? 0 : null)
  const [box, setBox] = useState<Box | null>(null)
  const [inMenu, setInMenu] = useState(false)
  const [place, setPlace] = useState<React.CSSProperties>({})
  const card = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const step = at === null ? null : STEPS[at]

  const go = useCallback((to: number) => {
    setAt(to)
    const page = STEPS[to].page
    if (page) router.push(page)
  }, [router])

  const end = useCallback((page = "/dashboard") => {
    setAt(null)
    router.push(page)
    void finishTour()
  }, [router])

  useEffect(() => {
    const replay = () => go(0)
    window.addEventListener("kredo-tour", replay)
    return () => window.removeEventListener("kredo-tour", replay)
  }, [go])

  useLayoutEffect(() => {
    if (!step) return
    let scrolled = false
    const measure = () => {
      const found = step.target ? find(step.target) : null
      if (step.target === "link" && found?.el && !scrolled) {
        scrolled = true
        found.el.scrollIntoView({ block: "center" })
      }
      const r = found?.el?.getBoundingClientRect()
      setInMenu(!!found?.inMenu && !!r)
      setBox(r ? { top: r.top - 4, left: r.left - 4, width: r.width + 8, height: r.height + 8 } : null)
      const h = card.current?.offsetHeight ?? 260
      const vw = window.innerWidth, vh = window.innerHeight
      if (!r) setPlace({ top: Math.max(12, (vh - h) / 2), left: Math.max(12, (vw - 360) / 2) })
      else if (step.target === "link") setPlace({ top: Math.min(r.bottom + 16, vh - h - 12), left: vw < 768 ? 12 : Math.max(12, Math.min(r.left, vw - 372)) })
      else if (vw < 768) setPlace(r.top < vh / 2 ? { top: r.bottom + 16, left: 12 } : { bottom: vh - r.top + 16, left: 12 })
      else if (r.left < 130) setPlace({ left: r.right + 20, top: Math.min(Math.max(12, r.top - 40), vh - h - 12) })
      else setPlace({ top: r.bottom + 16, left: Math.max(12, Math.min(r.right - 360, vw - 372)) })
    }
    measure()
    // The page for this step may still be loading, so keep looking for a few seconds
    const timer = setInterval(measure, 150)
    const stop = setTimeout(() => clearInterval(timer), 4000)
    window.addEventListener("resize", measure)
    return () => {
      clearInterval(timer)
      clearTimeout(stop)
      window.removeEventListener("resize", measure)
    }
  }, [step])

  useEffect(() => {
    if (at === null) return
    next.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && end()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [at, end])

  if (at === null || !step) return null
  const Icon = step.icon
  const first = at === 0
  const last = at === STEPS.length - 1
  const round = step.target === "new" || step.target === "alerts" || !!step.target?.startsWith("/")

  return (
    <div className="no-print fixed inset-0 z-[80]">
      {box ? (
        <div aria-hidden="true" className="pointer-events-none absolute border-2 border-white transition-all duration-300 motion-reduce:transition-none" style={{ ...box, borderRadius: round ? 999 : 20, boxShadow: "0 0 0 9999px rgb(4 5 10 / 55%)" }} />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-[#04050a]/70" />
      )}
      <div ref={card} role="dialog" aria-modal="true" aria-labelledby="tour-title" className="absolute w-[min(360px,calc(100vw-24px))] rounded-3xl bg-white p-5 text-[#10142a] shadow-2xl" style={place}>
        <div className="flex items-center justify-between">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2F5BFF] text-white"><Icon className="h-5 w-5" /></span>
          {!first && !last && <span className="text-xs font-semibold text-[#10142a]/55">{at} of {STEPS.length - 2}</span>}
        </div>
        <h2 id="tour-title" className="mt-3 text-xl font-extrabold">{first && name ? `${step.title}, ${name}` : step.title}</h2>
        <p className="mt-1.5 text-sm leading-6 text-[#10142a]/75">{step.text}</p>
        {inMenu && <p className="mt-2 text-xs font-semibold text-[#2F5BFF]">You will find this inside the menu button.</p>}
        <div className="mt-4 flex items-center gap-2">
          {!last && <button type="button" onClick={() => end()} className="h-11 rounded-full px-2 text-sm font-semibold text-[#10142a]/55">Skip tour</button>}
          <span className="flex-1" />
          {!first && <button type="button" onClick={() => go(at - 1)} className="h-11 rounded-full bg-[#10142a]/[0.07] px-5 text-sm font-semibold">Back</button>}
          {last && <button type="button" onClick={() => end("/settings")} className="h-11 rounded-full bg-[#10142a]/[0.07] px-4 text-sm font-semibold">Bank details</button>}
          <button ref={next} type="button" onClick={() => (last ? end() : go(at + 1))} className="h-11 rounded-full bg-[#2F5BFF] px-5 text-sm font-bold text-white">
            {first ? "Show me around" : last ? "Finish" : "Next"}
          </button>
        </div>
      </div>
    </div>
  )
}
