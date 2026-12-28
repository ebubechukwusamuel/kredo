"use client"

import Link from "next/link"
import { useState } from "react"
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion"
import { Menu, X } from "lucide-react"
import { KredoLogo } from "@/components/kredo-logo"

const LINKS = [
  ["#features", "Features"],
  ["#how", "How it works"],
  ["#for-you", "Who it's for"],
  ["/login", "Sign in"],
]

export function LandingNav() {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, "change", (y) => setSolid(y > 24))

  return (
    <header className={`kh-nav ${solid || open ? "is-solid" : ""}`}>
      <div className="kh-wrap kh-nav-row">
        <KredoLogo href="/" tagline={false} />
        <nav className="kh-nav-links" aria-label="Main">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href}>{label}</a>
          ))}
        </nav>
        <Link href="/register" className="kh-btn kh-btn-white kh-nav-cta">Get started</Link>
        <button type="button" className="kh-nav-toggle" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            className="kh-nav-sheet"
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            {LINKS.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
            ))}
            <Link href="/register" className="kh-btn kh-btn-blue">Get started</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
