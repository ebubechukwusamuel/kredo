"use client"

import Link from "next/link"
import { useRef } from "react"
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion"
import { KredoMark } from "@/components/kredo-logo"
import { Drift, Rise } from "./motion"

const STEPS = [
  { name: "Request", line: "A client fills in your page", tone: "light" },
  { name: "Proposal", line: "You reply with your price", tone: "deep" },
  { name: "Invoice", line: "They pay a deposit, then the balance", tone: "pale" },
]

function Sheet({ step, i, p, still }: { step: (typeof STEPS)[number]; i: number; p: MotionValue<number>; still: boolean }) {
  const side = i - 1
  const x = useTransform(p, [0.05, 0.5], still ? [side * 74, side * 74] : [side * 26, side * 74])
  const y = useTransform(p, [0.05, 0.5], still ? [side * 16, side * 16] : [side * 40, side * 16])
  const rotate = useTransform(p, [0.05, 0.5], still ? [side * 7, side * 7] : [-14, side * 7])
  return (
    <motion.div className={`kh-sheet kh-sheet-${step.tone}`} style={{ x: useTransform(x, (v) => `${v}%`), y: useTransform(y, (v) => `${v}%`), rotate, zIndex: i }}>
      <b>{step.name}</b>
      <span>{step.line}</span>
    </motion.div>
  )
}

export function Panels() {
  const ref = useRef<HTMLDivElement>(null)
  const still = !!useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })

  return (
    <div className="kh-dark">
      {/* From request to paid: the three sheets fan out as you scroll */}
      <section id="how" className="kh-slab kh-flow" ref={ref}>
        <div className="kh-giant" aria-hidden="true">Get paid</div>
        <div className="kh-sheets">
          {STEPS.map((s, i) => <Sheet key={s.name} step={s} i={i} p={scrollYProgress} still={still} />)}
        </div>
        <Rise className="kh-flow-copy">
          <h2>From first request to final payment</h2>
          <p>Each step carries into the next, so you never retype a client&apos;s details.</p>
          <Link href="/register" className="kh-pill">Start <i>›</i></Link>
        </Rise>
      </section>

      <section id="for-you" className="kh-slab kh-people">
        <h2 className="kh-people-title">
          <Rise><span>Made for people</span></Rise>
          <Rise delay={0.1}><span>who work for</span></Rise>
          <Rise delay={0.2}><span>themselves</span></Rise>
        </h2>
        <Drift by={70} className="kh-orb"><div className="kh-orb-ball"><KredoMark className="kh-orb-mark" /></div></Drift>
        <Drift by={30} className="kh-glass kh-glass-fields">
          {["Designers", "Developers", "Writers", "Photo and video", "Consultants", "Trades", "Agencies"].map((f) => <span key={f}>{f}</span>)}
        </Drift>
        <p className="kh-people-note">Pick your kind of work and your request page asks the right questions.</p>
      </section>

      <section className="kh-slab kh-money">
        <div className="kh-stars" aria-hidden="true" />
        <Rise className="kh-frame">
          <h2><b>Your money</b> goes straight to <span>your own</span> <b>bank account.</b></h2>
        </Rise>
        <Drift by={24} className="kh-tag kh-tag-a"><i /> Bank transfer</Drift>
        <Drift by={-24} className="kh-tag kh-tag-b"><i /> You confirm each payment</Drift>
        <Rise className="kh-money-note">
          <p>Clients see your account details on their invoice and tell you when they have paid. Kredo never holds your money.</p>
        </Rise>
      </section>
    </div>
  )
}
