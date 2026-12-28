"use client"

import Link from "next/link"
import { useRef } from "react"
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion"
import { KredoMark } from "@/components/kredo-logo"
import { StackItem } from "./stack"
import { Rise } from "./motion"

const STEPS = [
  { name: "Request", line: "A client fills in your page", tone: "light" },
  { name: "Proposal", line: "You reply with your price", tone: "deep" },
  { name: "Invoice", line: "They pay a deposit, then the balance", tone: "pale" },
]
const EASE = [0.22, 1, 0.36, 1] as const
const SEEN = { once: true, margin: "0px 0px -10% 0px" }

/** One card of the deck. It flies up from below and lands on the card before it. */
function Sheet({ step, i, p, still }: { step: (typeof STEPS)[number]; i: number; p: MotionValue<number>; still: boolean }) {
  const from = 0.05 + i * 0.13
  const land = [from, from + 0.13]
  // the earlier cards settle back a little as each new one arrives
  const after = 2 - i
  const y = useTransform(p, land, still ? [0, 0] : [110, 0])
  const rotate = useTransform(p, land, still ? [0, 0] : [i % 2 ? 9 : -9, (i - 1) * 2])
  const opacity = useTransform(p, [from, from + 0.03], still ? [1, 1] : [0, 1])
  const scale = useTransform(p, [from + 0.13, 0.05 + 2 * 0.13 + 0.13], still ? [1, 1] : [1, 1 - after * 0.05])
  const rise = useMotionTemplate`${y}vh`
  return (
    <motion.div className={`kh-sheet kh-sheet-${step.tone}`} style={{ y: rise, rotate, opacity, scale, zIndex: i, top: `calc(var(--gap) * ${i})` }}>
      <b>{step.name}</b>
      <span>{step.line}</span>
    </motion.div>
  )
}

/** "Get paid": the title appears, then the three steps pile up over it. */
function Deck() {
  const ref = useRef<HTMLElement>(null)
  const still = !!useReducedMotion()
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start 84px", "end end"] })
  // the title is already arriving while the section scrolls into view
  const { scrollYProgress: entering } = useScroll({ target: ref, offset: ["start end", "start 84px"] })
  const titleScale = useTransform(entering, [0.2, 1], still ? [1, 1] : [1.7, 1])
  const titleFade = useTransform(entering, [0.2, 0.8], still ? [1, 1] : [0, 1])
  const copyY = useTransform(p, [0.42, 0.56], still ? [0, 0] : [60, 0])
  const copyFade = useTransform(p, [0.42, 0.56], still ? [1, 1] : [0, 1])
  const away = useTransform(p, [0.68, 1], still ? [1, 1] : [1, 0.9])
  const dim = useTransform(p, [0.68, 1], still ? [0, 0] : [0, 0.6])

  return (
    <section ref={ref} className="kh-deck kh-stack">
      <div className="kh-deck-pin">
        <motion.div className="kh-slab kh-flow" style={{ scale: away }}>
          <motion.div className="kh-giant" aria-hidden="true" style={{ scale: titleScale, opacity: titleFade }}>Get paid</motion.div>
          <div className="kh-sheets">
            {STEPS.map((s, i) => <Sheet key={s.name} step={s} i={i} p={p} still={still} />)}
          </div>
          <motion.div className="kh-flow-copy" style={{ y: copyY, opacity: copyFade }}>
            <h2>From first request to final payment</h2>
            <p>Each step carries into the next, so you never retype a client&apos;s details.</p>
            <Link href="/register" className="kh-pill">Start <i>›</i></Link>
          </motion.div>
          <motion.div className="kh-shade" style={{ opacity: dim }} aria-hidden="true" />
        </motion.div>
      </div>
    </section>
  )
}

const FIELDS = ["Designers", "Developers", "Writers", "Photo and video", "Consultants", "Trades", "Agencies"]
const MONEY = "Your* money* goes straight to your own bank* account.*".split(" ")

export function Panels() {
  const still = !!useReducedMotion()
  const show = (from: Record<string, number>, delay = 0) => ({
    initial: still ? false : { opacity: 0, ...from },
    whileInView: { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 },
    viewport: SEEN,
    transition: { duration: 0.8, delay, ease: EASE },
  })

  return (
    <>
      <span id="how" className="kh-anchor" />
      <Deck />

      <span id="for-you" className="kh-anchor" />
      <StackItem className="kh-over kh-sheetwrap">
        <section className="kh-slab kh-people">
          <h2 className="kh-people-title">
            {["Made for people", "who work for", "themselves"].map((line, i) => (
              <motion.span key={line} {...show({ x: i % 2 ? 120 : -120 }, i * 0.12)}>{line} </motion.span>
            ))}
          </h2>
          <div className="kh-orb">
            <motion.div className="kh-orb-ball" initial={still ? false : { opacity: 0, scale: 0.3, rotate: -90 }} whileInView={{ opacity: 1, scale: 1, rotate: -6 }} viewport={SEEN} transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.25 }}>
              <KredoMark className="kh-orb-mark" />
            </motion.div>
          </div>
          <div className="kh-glass-fields">
            {FIELDS.map((f, i) => <motion.span key={f} {...show({ y: 24, scale: 0.6 }, 0.3 + i * 0.07)}>{f}</motion.span>)}
          </div>
          <p className="kh-people-note">Pick your kind of work and your request page asks the right questions.</p>
        </section>
      </StackItem>

      <StackItem className="kh-sheetwrap">
        <section className="kh-slab kh-money">
          <div className="kh-stars" aria-hidden="true" />
          <div className="kh-frame">
            <motion.i className="kh-line kh-line-h" initial={still ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={SEEN} transition={{ duration: 1.2, ease: EASE }} />
            <motion.i className="kh-line kh-line-v" initial={still ? false : { scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={SEEN} transition={{ duration: 1.2, delay: 0.2, ease: EASE }} />
            <h2>
              {MONEY.map((w, i) => (
                <motion.span key={i} className={w.endsWith("*") ? "is-bright" : ""} {...show({ y: 28 }, 0.3 + i * 0.09)}>{w.replace("*", "")} </motion.span>
              ))}
            </h2>
          </div>
          <motion.div className="kh-tag kh-tag-a" {...show({ x: 160 }, 0.9)}><i /> Bank transfer</motion.div>
          <motion.div className="kh-tag kh-tag-b" {...show({ x: -160 }, 1.05)}><i /> You confirm each payment</motion.div>
          <Rise className="kh-money-note">
            <p>Clients see your account details on their invoice and tell you when they have paid. Kredo never holds your money.</p>
          </Rise>
        </section>
      </StackItem>
    </>
  )
}
