"use client"

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { useEffect, useRef, useState } from "react"
import { Paperclip } from "lucide-react"
import { Rise } from "./motion"

export function Features() {
  const still = useReducedMotion()
  const once = { once: true, margin: "0px 0px -15% 0px" }

  // On a computer the three cards start as one loose pile and deal out into place.
  // On a phone they stick and stack on each other (see home.css).
  const bento = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const q = window.matchMedia("(min-width: 861px)")
    const set = () => setWide(q.matches)
    set()
    q.addEventListener("change", set)
    return () => q.removeEventListener("change", set)
  }, [])
  const { scrollYProgress: p } = useScroll({ target: bento, offset: ["start end", "start 0.3"] })
  const deal = wide && !still
  const leftX = useTransform(p, [0, 1], ["52%", "0%"])
  const rightX = useTransform(p, [0, 1], ["-52%", "0%"])
  const tiltL = useTransform(p, [0, 1], [-10, 0])
  const tiltR = useTransform(p, [0, 1], [9, 0])
  const lowY = useTransform(p, [0, 1], [-170, 0])
  const small = useTransform(p, [0, 1], [0.86, 1])
  return (
    <section className="kh-light">
      <div className="kh-wrap">
        <Rise className="kh-head">
          <h2>Everything between<br />hello and paid</h2>
          <p>Your clients, their requests and your money, kept together from the first message to the final payment.</p>
        </Rise>

        <div className="kh-bento" ref={bento}>
          <motion.div className="kh-card kh-card-1" style={deal ? { x: leftX, rotate: tiltL, scale: small } : { x: 0, rotate: 0, scale: 1 }}>
            <h3>Know what you earn</h3>
            <p>Confirmed payments add up on your dashboard, in your own currency.</p>
            <div className="kh-panel">
              <span>Paid to you this month</span>
              <strong>₦860,000</strong>
              <svg viewBox="0 0 300 110" className="kh-chart" aria-hidden="true">
                <line x1="0" x2="300" y1="40" y2="40" /><line x1="0" x2="300" y1="75" y2="75" />
                <motion.path
                  d="M4 98C40 94 62 80 88 50S124 12 140 40S170 92 196 70S226 42 246 62S278 66 296 30"
                  initial={still ? false : { pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={once}
                  transition={{ duration: 1.8, ease: "easeInOut" }}
                />
              </svg>
            </div>
          </motion.div>

          <motion.div className="kh-card kh-card-2" style={deal ? { x: rightX, rotate: tiltR, scale: small } : { x: 0, rotate: 0, scale: 1 }}>
            <h3>Your own request page</h3>
            <p>Share one link. Clients say what they need and attach files.</p>
            <div className="kh-panel">
              <span>kredo / your-name</span>
              <div className="kh-field">What do you need?<b>A logo and packaging</b></div>
              <div className="kh-field">Budget<b>₦200,000 to ₦500,000</b></div>
              <div className="kh-field kh-file"><Paperclip size={13} /> sketch.jpg</div>
            </div>
          </motion.div>

          <motion.div className="kh-card kh-card-wide kh-card-3" style={deal ? { y: lowY, scale: small } : { y: 0, scale: 1 }}>
            <div>
              <h3>See who still owes you</h3>
              <p>Every invoice shows where it stands: sent, deposit paid, paid in full or overdue.</p>
            </div>
            <div className="kh-panel kh-table" aria-hidden="true">
              {[["Amina B.", "Website design", 50, "Deposit paid"], ["Tunde A.", "Brand identity", 100, "Paid"], ["Zainab M.", "Event photos", 100, "Paid"], ["Chidi O.", "Pitch deck", 8, "Sent"]].map(([who, what, pct, state], i) => (
                <div key={who as string} className="kh-tr">
                  <b>{who}</b>
                  <span>{what}</span>
                  <i><motion.u
                    initial={still ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: (pct as number) / 100 }}
                    style={still ? { scaleX: (pct as number) / 100 } : undefined}
                    viewport={once}
                    transition={{ duration: 0.9, delay: 0.15 * i }}
                  /></i>
                  <em>{state}</em>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
