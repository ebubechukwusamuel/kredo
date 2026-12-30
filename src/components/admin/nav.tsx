"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { LayoutDashboard, Users, Activity, Wallet, Send, MessageSquare, HeartPulse, ArrowLeft, LogOut } from "lucide-react"
import { KredoMark } from "@/components/kredo-logo"

export const adminItems = [
  { href: "/admin", label: "Overview", sub: "Everything happening in Kredo", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", sub: "Everyone with an account", icon: Users },
  { href: "/admin/activity", label: "Activity", sub: "Every action, newest first", icon: Activity },
  { href: "/admin/money", label: "Money", sub: "Invoices and payments on Kredo", icon: Wallet },
  { href: "/admin/messages", label: "Messages", sub: "Talk to your users", icon: Send },
  { href: "/admin/feedback", label: "Feedback", sub: "Ratings and messages from users", icon: MessageSquare },
  { href: "/admin/health", label: "Health", sub: "What is working and what failed", icon: HeartPulse },
]

const isOn = (path: string, to: string) => (to === "/admin" ? path === to : path.startsWith(to))

/** The same slim rail as the app on computers; a labelled side bar on phones. */
export function AdminNav({ feedback }: { feedback: number }) {
  const path = usePathname()
  return (
    <div className="rail ad-rail">
      <Link href="/admin" aria-label="Admin overview" className="ad-mark"><KredoMark className="h-7 w-7" /></Link>
      <nav aria-label="Admin">
        {adminItems.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} title={label} aria-current={isOn(path, href) ? "page" : undefined} className={isOn(path, href) ? "rail-item rail-item-active" : "rail-item"}>
            <Icon className="h-[19px] w-[19px]" />
            <span className="ad-label">{label}</span>
            {href === "/admin/feedback" && feedback > 0 && <b>{feedback}</b>}
          </Link>
        ))}
      </nav>
      <div className="ad-rail-end">
        <Link href="/dashboard" title="Back to my Kredo" className="rail-item"><ArrowLeft className="h-[19px] w-[19px]" /><span className="ad-label">Back to my Kredo</span></Link>
        <button type="button" title="Sign out" className="rail-item" onClick={() => signOut({ redirectTo: "/admin/login" })}><LogOut className="h-[19px] w-[19px]" /><span className="ad-label">Sign out</span></button>
      </div>
    </div>
  )
}
