"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Users, Activity, Wallet, Send, MessageSquare, HeartPulse } from "lucide-react"

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/activity", label: "Activity", icon: Activity },
  { href: "/admin/money", label: "Money", icon: Wallet },
  { href: "/admin/messages", label: "Messages", icon: Send },
  { href: "/admin/feedback", label: "Feedback", icon: MessageSquare },
  { href: "/admin/health", label: "Health", icon: HeartPulse },
]

export function AdminNav({ feedback }: { feedback: number }) {
  const path = usePathname()
  return (
    <nav aria-label="Admin" className="ad-nav">
      {items.map(({ href, label, icon: Icon }) => {
        const on = href === "/admin" ? path === href : path.startsWith(href)
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}>
            <Icon className="h-4 w-4" />
            {label}
            {href === "/admin/feedback" && feedback > 0 && <b>{feedback}</b>}
          </Link>
        )
      })}
    </nav>
  )
}
