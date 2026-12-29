"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** Reloads the numbers every 15 seconds while the page is on screen. */
export function Live() {
  const router = useRouter()
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === "visible" && router.refresh(), 15_000)
    return () => clearInterval(timer)
  }, [router])
  return <span className="ad-live"><i />Updates every 15 seconds</span>
}
