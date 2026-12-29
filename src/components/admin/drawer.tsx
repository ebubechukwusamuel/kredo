"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"

/** The admin side bar. On phones it slides in from a button at the bottom of the screen. */
export function AdminDrawer({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  // Remembers which page it was opened on, so moving to another page closes it
  const [openedOn, setOpenedOn] = useState<string | null>(null)
  const open = openedOn === path

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenedOn(null)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <>
      {open && <div className="ad-scrim" onClick={() => setOpenedOn(null)} aria-hidden="true" />}
      <aside id="ad-side" className={open ? "ad-side open" : "ad-side"} onClick={(e) => (e.target as HTMLElement).closest("a") && setOpenedOn(null)}>
        {children}
      </aside>
      <button type="button" className="ad-toggle" aria-controls="ad-side" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpenedOn(open ? null : path)}>
        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
    </>
  )
}
