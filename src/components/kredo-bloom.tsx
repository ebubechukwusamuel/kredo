"use client"

import { useId } from "react"

/** The "you've been paid" flower: request, proposal, invoice, paid. */
export function KredoBloom({ size = 72 }: { size?: number }) {
  const id = useId().replace(/:/g, "")
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true" style={{ isolation: "isolate", display: "block", margin: "0 auto" }}>
      <defs>
        <linearGradient id={`${id}0`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#00E5A8" /><stop offset="1" stopColor="#00B3FF" /></linearGradient>
        <linearGradient id={`${id}1`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#00B3FF" /><stop offset="1" stopColor="#6C5CFF" /></linearGradient>
        <linearGradient id={`${id}2`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6C5CFF" /><stop offset="1" stopColor="#E54BD0" /></linearGradient>
        <linearGradient id={`${id}3`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#C6FF4A" /><stop offset="1" stopColor="#00E5A8" /></linearGradient>
      </defs>
      <g transform="rotate(45 100 100)">
        <path transform="rotate(0 100 100)" d="M100 100C60 92 50 62 66 40C82 18 120 18 134 40C148 62 140 92 100 100Z" fill={`url(#${id}0)`} opacity=".9" style={{ mixBlendMode: "screen" }} />
        <path transform="rotate(90 100 100)" d="M100 100C60 92 50 62 66 40C82 18 120 18 134 40C148 62 140 92 100 100Z" fill={`url(#${id}1)`} opacity=".9" style={{ mixBlendMode: "screen" }} />
        <path transform="rotate(180 100 100)" d="M100 100C60 92 50 62 66 40C82 18 120 18 134 40C148 62 140 92 100 100Z" fill={`url(#${id}2)`} opacity=".9" style={{ mixBlendMode: "screen" }} />
        <path transform="rotate(270 100 100)" d="M100 100C60 92 50 62 66 40C82 18 120 18 134 40C148 62 140 92 100 100Z" fill={`url(#${id}3)`} opacity=".9" style={{ mixBlendMode: "screen" }} />
        </g>
      <circle cx="100" cy="100" r="13" fill="#fff" />
    </svg>
  )
}
