"use client"

import Link from "next/link"
import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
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

  return (
    <motion.header className="kh-nav" initial={{ y: -90 }} animate={{ y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
      <div className="kh-nav-row">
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
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            {LINKS.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
            ))}
            <Link href="/register" className="kh-btn kh-btn-blue">Get started</Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  )
}
