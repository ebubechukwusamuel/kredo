"use client"

import Link from "next/link"
import { useRef } from "react"
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { KredoLogo, KredoWordmark } from "@/components/kredo-logo"
import { Rise } from "./motion"

export function LandingFooter({ year }: { year: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] })
  const y = useTransform(scrollYProgress, [0, 1], still ? ["0%", "0%"] : ["75%", "0%"])

  return (
    <footer className="kh-footer">
      <div className="kh-wrap">
        <div className="kh-footer-box">
          <Rise className="kh-footer-top">
            <div>
              <h2>Take control of <em>your work</em></h2>
              <p>Free to start. Set up takes three short steps.</p>
            </div>
            <form action="/register" method="get">
              <label htmlFor="start-email">Start with your email</label>
              <div>
                <input id="start-email" name="email" type="email" required placeholder="Enter your email" autoComplete="email" />
                <button type="submit">Start free</button>
              </div>
            </form>
          </Rise>

          <div className="kh-footer-links">
            <Rise className="kh-footer-brand">
              <KredoLogo href="/" tagline={false} />
              <p>Requests, proposals, invoices and payments for independent workers.</p>
            </Rise>
            <Rise delay={0.12}>
              <h3>Product</h3>
              <a href="#features">Features</a>
              <a href="#how">How it works</a>
              <a href="#for-you">Who it&apos;s for</a>
            </Rise>
            <Rise delay={0.24}>
              <h3>Account</h3>
              <Link href="/register">Create account</Link>
              <Link href="/login">Sign in</Link>
            </Rise>
          </div>

          <p className="kh-copy">© {year} Kredo. All rights reserved.</p>
          <div ref={ref} className="kh-bigword">
            <motion.div style={{ y }}><KredoWordmark className="kh-bigword-svg" /></motion.div>
          </div>
        </div>
      </div>
    </footer>
  )
}
