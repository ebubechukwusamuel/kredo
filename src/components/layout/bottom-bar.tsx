"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import * as Dialog from "@radix-ui/react-dialog"
import { LayoutDashboard, Inbox, Receipt, Plus, Menu, Settings, LogOut, Users, FileText, X, Bell, MessageSquare, Compass } from "lucide-react"
import { cn } from "@/lib/utils"
import { startTour } from "@/components/tour"
import { navItems, isActivePath } from "./sidebar"

const createItems = [
  { href: "/invoices/new", label: "New invoice", icon: Receipt },
  { href: "/proposals/new", label: "New proposal", icon: FileText },
  { href: "/clients/new", label: "New client", icon: Users },
]
const menuItems = [{ href: "/alerts", label: "Alerts", icon: Bell }, ...navItems, { href: "/feedback", label: "Feedback", icon: MessageSquare }, { href: "/settings", label: "Settings", icon: Settings }]

/** Phone navigation: separate floating buttons, with sheets that slide up for everything else. */
export function BottomBar({ pendingRequests, pendingPayments }: { pendingRequests: number; pendingPayments: number }) {
  const pathname = usePathname()
  const [sheet, setSheet] = useState<null | "create" | "menu">(null)

  const link = (href: string, label: string, Icon: typeof Inbox, dot = false) => (
    <Link href={href} aria-label={label} aria-current={isActivePath(pathname, href) ? "page" : undefined} className={cn("dock-button", isActivePath(pathname, href) && "dock-button-active")}>
      <Icon className="h-[22px] w-[22px]" />
      {dot && <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-[#FF5A36]" />}
    </Link>
  )
  const items = sheet === "create" ? createItems : menuItems

  return (
    <>
      <nav aria-label="Main" className="dock no-print">
        {link("/dashboard", "Dashboard", LayoutDashboard)}
        {link("/requests", "Requests", Inbox, pendingRequests > 0)}
        <button type="button" aria-label="Create new" data-tour="new" onClick={() => setSheet("create")} className="dock-button !bg-[#2F5BFF] !text-white">
          <Plus className="h-6 w-6" />
        </button>
        {link("/invoices", "Invoices", Receipt, pendingPayments > 0)}
        <button type="button" aria-label="More pages" data-tour="menu" onClick={() => setSheet("menu")} className="dock-button">
          <Menu className="h-[22px] w-[22px]" />
        </button>
      </nav>

      <Dialog.Root open={sheet !== null} onOpenChange={(open) => !open && setSheet(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/65 md:hidden" />
          <Dialog.Content aria-describedby={undefined} className="sheet md:hidden">
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-white/20" />
            <div className="mb-4 flex items-center justify-between">
              <Dialog.Title className="text-lg font-bold text-white">{sheet === "create" ? "Create" : "Menu"}</Dialog.Title>
              <Dialog.Close aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white">
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {items.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} onClick={() => setSheet(null)} className={cn("flex min-h-[86px] flex-col items-center justify-center gap-2 rounded-2xl px-1 text-center text-xs font-semibold", sheet === "menu" && isActivePath(pathname, href) ? "bg-[#2F5BFF] text-white" : "bg-white/[0.06] text-white/80")}>
                  <Icon className="h-5 w-5" />
                  {label}
                </Link>
              ))}
            </div>
            {sheet === "menu" && (
              <button type="button" onClick={() => { setSheet(null); startTour() }} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white/[0.06] text-sm font-semibold text-white/80">
                <Compass className="h-4 w-4" /> Take the tour
              </button>
            )}
            {sheet === "menu" && (
              <button type="button" onClick={() => signOut({ redirectTo: "/login" })} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white/[0.04] text-sm font-semibold text-red-400">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}
