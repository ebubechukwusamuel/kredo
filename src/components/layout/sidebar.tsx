"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { LayoutDashboard, Users, FileText, Receipt, Timer, LayoutTemplate, Briefcase, Inbox, Settings, LogOut, MessageSquare } from "lucide-react"
import { cn } from "@/lib/utils"
import { KredoMark } from "@/components/kredo-logo"

export const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/requests", label: "Requests", icon: Inbox },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/projects", label: "Projects", icon: Briefcase },
  { href: "/proposals", label: "Proposals", icon: FileText },
  { href: "/invoices", label: "Invoices", icon: Receipt },
  { href: "/time", label: "Countdown", icon: Timer },
  { href: "/templates", label: "Templates", icon: LayoutTemplate },
]

export const isActivePath = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/")

/** Slim floating icon rail for tablet and computer. The open page's icon sits in a tab that flows into the page. */
export function Sidebar() {
  const pathname = usePathname()

  const item = ({ href, label, icon: Icon }: (typeof navItems)[number]) => {
    const active = isActivePath(pathname, href)
    return (
      <Link key={href} href={href} aria-label={label} title={label} aria-current={active ? "page" : undefined} className={cn("rail-item", active && "rail-item-active")}>
        <Icon className="h-[19px] w-[19px]" />
      </Link>
    )
  }

  return (
    <aside className="rail">
      <Link href="/dashboard" aria-label="Kredo dashboard" className="mb-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white">
        <KredoMark className="h-7 w-7" />
      </Link>
      <nav aria-label="Main" className="flex w-full flex-col items-stretch gap-1">
        {navItems.map(item)}
      </nav>
      <div className="mt-auto flex w-full flex-col items-stretch gap-1 pt-4">
        {item({ href: "/feedback", label: "Send feedback", icon: MessageSquare })}
        {item({ href: "/settings", label: "Settings", icon: Settings })}
        <button type="button" onClick={() => signOut({ redirectTo: "/login" })} aria-label="Sign out" title="Sign out" className="rail-item">
          <LogOut className="h-[19px] w-[19px]" />
        </button>
      </div>
    </aside>
  )
}
