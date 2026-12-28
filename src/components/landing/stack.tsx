"use client"

import { motion, useMotionValue, useReducedMotion } from "framer-motion"
import { useEffect, useRef } from "react"

/**
 * One sheet in the stack. It pins to the screen, and the next sheet slides up over it
 * while this one shrinks and dims. A sheet taller than the screen scrolls through first.
 */
export function StackItem({ children, pinAt = 84, className = "" }: { children: React.ReactNode; pinAt?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  const scale = useMotionValue(1)
  const shade = useMotionValue(0)

  useEffect(() => {
    const el = ref.current
    if (!el || still) return
    const update = () => {
      const vh = window.innerHeight
      el.style.top = `${Math.min(pinAt, vh - el.offsetHeight)}px`
      let next = el.nextElementSibling
      while (next && !next.classList.contains("kh-stack")) next = next.nextElementSibling
      const own = el.getBoundingClientRect()
      const over = next ? (Math.min(own.bottom, vh) - next.getBoundingClientRect().top) / (vh * 0.85) : 0
      const covered = Math.max(0, Math.min(1, over))
      scale.set(1 - 0.08 * covered)
      shade.set(0.6 * covered)
    }
    update()
    const sizes = new ResizeObserver(update)
    sizes.observe(el)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      sizes.disconnect()
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [pinAt, still, scale, shade])

  return (
    <div ref={ref} className={`kh-stack ${className}`}>
      <motion.div className="kh-stack-in" style={{ scale }}>
        {children}
        <motion.div className="kh-shade" style={{ opacity: shade }} aria-hidden="true" />
      </motion.div>
    </div>
  )
}
