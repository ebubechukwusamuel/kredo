"use client"

import { usePathname } from "next/navigation"
import { Search, ShieldCheck } from "lucide-react"
import { adminItems } from "@/components/admin/nav"
import { KredoMark } from "@/components/kredo-logo"

export function AdminHeader() {
  const path = usePathname()
  const page = [...adminItems].reverse().find((i) => path === i.href || path.startsWith(i.href + "/")) ?? adminItems[0]
  return (
    <header className="ad-head">
      <span className="ad-head-logo"><KredoMark className="h-7 w-7" /></span>
      <div className="ad-head-title">
        <p>{page.label}</p>
        <span>{page.sub}</span>
      </div>
      <form action="/admin/users" role="search" className="ad-head-search">
        <Search className="h-4 w-4" aria-hidden="true" />
        <input name="q" type="search" aria-label="Find a user" placeholder="Find a user" />
      </form>
      <span className="ad-chip"><ShieldCheck className="h-4 w-4" />Admin</span>
    </header>
  )
}
