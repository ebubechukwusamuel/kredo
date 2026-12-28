"use client"

import Link from "next/link"
import { useRef } from "react"
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { ArrowDownToLine, Check, FilePlus2, Send } from "lucide-react"
import { KredoMark, KredoWordmark } from "@/components/kredo-logo"

const EASE = [0.22, 1, 0.36, 1] as const

/** The three shapes of the Kredo mark, drawn as fine rings. */
function Rings({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth=".7">
      {[1.12, 0.96, 0.8, 0.64, 0.48, 0.32].map((s) => (
        <g key={s} transform={`translate(102 100) scale(${s}) translate(-102 -100)`}>
          <rect x="34" y="22" width="56" height="156" rx="28" vectorEffect="non-scaling-stroke" />
          <path d="M98 98V66Q98 22 142 22H170V54Q170 98 126 98Z" vectorEffect="non-scaling-stroke" />
          <path d="M98 102H126Q170 102 170 146V178H142Q98 178 98 134Z" vectorEffect="non-scaling-stroke" />
        </g>
      ))}
    </svg>
  )
}

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const still = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] })
  const move = (to: number) => [0, still ? 0 : to]
  const phoneY = useTransform(scrollYProgress, [0, 1], move(-24))
  const leftX = useTransform(scrollYProgress, [0, 1], move(-28))
  const rightX = useTransform(scrollYProgress, [0, 1], move(28))
  const floatY = useTransform(scrollYProgress, [0, 1], move(-70))
  const turn = useTransform(scrollYProgress, [0, 1], move(60))

  const enter = (delay: number) => ({
    initial: still ? false : ({ opacity: 0, y: 30 } as const),
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, delay, ease: EASE },
  })

  return (
    <section ref={ref} className="kh-hero">
      <motion.div className="kh-rings kh-rings-left" style={{ rotate: turn }}><Rings className="kh-rings-svg" /></motion.div>
      <motion.div className="kh-rings kh-rings-right" style={{ rotate: turn }}><Rings className="kh-rings-svg" /></motion.div>

      <div className="kh-wrap kh-hero-copy">
        <motion.h1 {...enter(0)}>One place to run<br />your freelance business</motion.h1>
        <motion.p {...enter(0.1)}>Take requests, send proposals, invoice clients and see who has paid, without juggling five apps.</motion.p>
        <motion.div className="kh-actions" {...enter(0.2)}>
          <Link href="/register" className="kh-btn kh-btn-blue">Get started free</Link>
          <a href="#how" className="kh-btn kh-btn-ghost">See how it works</a>
        </motion.div>
      </div>

      <div className="kh-stage">
        <div className="kh-horizon" aria-hidden="true" />

        <motion.div className="kh-float kh-float-a" style={{ x: leftX, y: floatY }} {...{ initial: still ? false : { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: 0.7 } }}>
          <span>Deposit received</span>
          <strong>₦125,000</strong>
          <em><Check size={12} strokeWidth={3} /> Confirmed by you</em>
        </motion.div>
        <motion.div className="kh-float kh-float-b" style={{ x: rightX, y: floatY }} initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.85 }}>
          <span>Proposal sent</span>
          <strong>Brand identity</strong>
          <em><Send size={12} /> Delivered by email</em>
        </motion.div>
        <motion.div className="kh-float kh-float-c" style={{ x: rightX }} initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
          <KredoMark className="kh-float-mark" /> <b>Paid in full</b>
        </motion.div>

        <motion.div className="kh-phone-wrap" style={{ y: phoneY }}>
          <motion.div className="kh-phone" initial={still ? false : { opacity: 0, y: 90 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.25, ease: EASE }} aria-label="Example of the Kredo dashboard on a phone" role="img">
            <div className="kh-screen">
              <div className="kh-island" />
              <div className="kh-phone-top">
                <KredoMark className="kh-phone-mark" />
                <KredoWordmark className="kh-phone-word" />
              </div>
              <div className="kh-balance">
                <span>Paid to you this month</span>
                <strong>₦860,000</strong>
                <span>₦250,000 still to come</span>
              </div>
              <div className="kh-phone-actions">
                <div><FilePlus2 size={14} /> Invoice</div>
                <div><Send size={14} /> Proposal</div>
              </div>
              <div className="kh-list">
                <p>Recent invoices</p>
                {[["Website design", "₦250,000", "Deposit paid"], ["Brand identity", "₦420,000", "Paid"], ["Photo coverage", "₦190,000", "Paid"]].map(([n, a, s]) => (
                  <div key={n} className="kh-row">
                    <i><ArrowDownToLine size={13} /></i>
                    <span><b>{n}</b><small>{s}</small></span>
                    <b>{a}</b>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
