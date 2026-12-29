"use client"

import { useEffect } from "react"

/** Makes the signed-in screens behave like an app: no pinch or double-tap zoom. iPhone ignores the viewport tag, so this covers it. */
export function NoZoom() {
  useEffect(() => {
    const root = document.documentElement
    root.style.touchAction = "pan-x pan-y"
    const stop = (e: Event) => e.preventDefault()
    // Safari's own pinch events
    document.addEventListener("gesturestart", stop)
    document.addEventListener("gesturechange", stop)
    return () => {
      root.style.touchAction = ""
      document.removeEventListener("gesturestart", stop)
      document.removeEventListener("gesturechange", stop)
    }
  }, [])
  return null
}
