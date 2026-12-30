"use client"

import { useSession, signOut } from "next-auth/react"
import * as Avatar from "@radix-ui/react-avatar"
import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import {
  LogOut,
  Settings,
  ChevronDown,
  Bell,
  Plus,
  Search,
  Users,
  FileText,
  Receipt,
  ShieldCheck,
  Compass,
} from "lucide-react"
import Link from "next/link"
import { startTour } from "@/components/tour"
import { KredoLogo } from "@/components/kredo-logo"

const quickActions = [
  { href: "/clients/new", label: "Client", icon: Users },
  { href: "/proposals/new", label: "Proposal", icon: FileText },
  { href: "/invoices/new", label: "Invoice", icon: Receipt },
]

export function Header({ alerts, admin }: { alerts: number; admin: boolean }) {
  const { data: session } = useSession()
  const initials = (session?.user?.name || session?.user?.email || "U")
    .charAt(0)
    .toUpperCase()

  return (
    <header className="app-header relative z-40 mx-2.5 mt-2.5 md:ml-1 flex min-h-16 items-center justify-between gap-3 rounded-full border border-white/10 bg-[#101113] pl-3 pr-2.5 sm:mx-5 sm:mt-4 sm:pl-6 sm:pr-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="md:hidden">
          <KredoLogo tagline={false} />
        </span>
        <div className="hidden min-w-0 md:block">
          <p className="truncate text-[17px] font-bold leading-tight text-white">
            Hello{session?.user?.name ? `, ${session.user.name.split(" ")[0]}` : ""}
          </p>
          <p className="truncate text-xs text-white/50">Here is how your work is going.</p>
        </div>
      </div>

      {session?.user && (
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <form action="/search" role="search" className="hidden h-10 items-center gap-2 rounded-full bg-white/[0.06] px-4 focus-within:ring-2 focus-within:ring-[#2F5BFF] lg:flex">
            <Search className="h-4 w-4 text-white/45" />
            <input name="q" type="search" aria-label="Search" placeholder="Search clients, invoices" className="header-search" />
          </form>
          <Link href="/search" aria-label="Search" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/70 lg:hidden">
            <Search className="h-4 w-4" />
          </Link>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger data-tour="new" className="hidden h-10 items-center gap-2 rounded-full bg-[#2F5BFF] px-4 text-sm font-semibold text-white outline-none transition-all hover:bg-[#4F7BFF] md:flex">
              <Plus className="h-4 w-4" />
              New
              <ChevronDown className="h-3.5 w-3.5 text-white/70" />
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={8}
                className="z-50 min-w-[190px] overflow-hidden rounded-2xl border border-white/10 bg-[#121527]/95 p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur-xl"
              >
                {quickActions.map((action) => {
                  const Icon = action.icon
                  return (
                    <DropdownMenu.Item key={action.href} asChild>
                      <Link
                        href={action.href}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-white/75 outline-none transition-colors hover:bg-white/[0.06] hover:text-white"
                      >
                        <Icon className="h-4 w-4 text-blue-300" />
                        New {action.label}
                      </Link>
                    </DropdownMenu.Item>
                  )
                })}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          <Link
            href="/alerts"
            data-tour="alerts"
            aria-label={alerts ? `${alerts} alerts` : "Alerts"}
            className="relative hidden h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/70 hover:text-white sm:flex"
          >
            <Bell className="h-4 w-4" />
            {alerts > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#FF5A36]" />}
          </Link>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger className="flex h-10 items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.05] px-2.5 outline-none transition-all hover:border-white/18 hover:bg-white/[0.09] sm:px-3">
              <Avatar.Root className="brand-gradient flex h-7 w-7 items-center justify-center overflow-hidden rounded-full shadow-[0_10px_24px_rgba(47,91,255,0.24)]">
                {session.user.image ? (
                  <Avatar.Image src={session.user.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Avatar.Fallback className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
                    {initials}
                  </Avatar.Fallback>
                )}
              </Avatar.Root>
              <span className="hidden text-sm font-medium text-white/80 sm:inline">
                {session.user.name?.split(" ")[0] || session.user.email}
              </span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-white/30 sm:block" />
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={8}
                className="z-50 min-w-[220px] overflow-hidden rounded-2xl border border-white/10 bg-[#121527]/95 p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur-xl"
              >
                <div className="mb-1 px-3 py-2.5">
                  <p className="text-xs font-semibold text-white/90">{session.user.name || "User"}</p>
                  <p className="text-xs text-white/40">{session.user.email}</p>
                </div>
                <DropdownMenu.Separator className="my-1 border-t border-white/10" />

                {admin && (
                  <DropdownMenu.Item asChild>
                    <Link href="/admin" className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[#FFB800] outline-none hover:bg-white/[0.06]">
                      <ShieldCheck className="h-4 w-4" />
                      Admin dashboard
                    </Link>
                  </DropdownMenu.Item>
                )}

                <DropdownMenu.Item asChild>
                  <Link
                    href="/settings"
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-white/70 outline-none transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenu.Item>

                <DropdownMenu.Item onSelect={startTour} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-white/70 outline-none hover:bg-white/[0.06] hover:text-white">
                  <Compass className="h-4 w-4" />
                  Take the tour
                </DropdownMenu.Item>

                <DropdownMenu.Separator className="my-1 border-t border-white/10" />

                <DropdownMenu.Item
                  onClick={() => signOut({ redirectTo: "/login" })}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-400 outline-none transition-colors hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      )}
    </header>
  )
}
