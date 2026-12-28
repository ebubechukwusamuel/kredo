"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Plus } from "lucide-react"
import { cn } from "@/lib/utils"

export type TileInvoice = { id: string; number: string; client: string; amount: string; status: string; group: "paid" | "unpaid" | "other"; note: string }

const tabs = [
  { key: "all", label: "All" },
  { key: "unpaid", label: "Unpaid" },
  { key: "paid", label: "Paid" },
] as const

const dot: Record<string, string> = { PAID: "bg-emerald-400", OVERDUE: "bg-red-500", PARTIAL: "bg-amber-400", SENT: "bg-sky-400", VIEWED: "bg-sky-400" }

export function InvoiceTiles({ invoices }: { invoices: TileInvoice[] }) {
  const [tab, setTab] = useState<(typeof tabs)[number]["key"]>("all")
  const shown = invoices.filter((i) => tab === "all" || i.group === tab).slice(0, 7)

  return (
    <section className="tile p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-white">My invoices</h2>
        <div className="flex items-center gap-2">
          {tabs.map((t) => (
            <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => setTab(t.key)} className={cn("h-9 rounded-full px-4 text-xs font-semibold", tab === t.key ? "bg-white text-black" : "bg-white/[0.07] text-white/70 hover:text-white")}>
              {t.label}
            </button>
          ))}
          <Link href="/invoices" aria-label="See all invoices" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.07] text-white hover:bg-white/15">
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {shown.map((inv, i) => (
          <Link key={inv.id} href={`/invoices/${inv.id}`} className={cn("flex min-h-[134px] min-w-0 flex-col justify-between rounded-[18px] p-4 transition-transform hover:-translate-y-0.5", i === 0 ? "bg-[#2F5BFF]" : "bg-[#1f2024]")}>
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-white/70">
              <span className="truncate">{inv.number}</span>
              <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", dot[inv.status] ?? "bg-white/30")} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{inv.client}</p>
              <p className="mt-0.5 truncate text-base font-bold text-white">{inv.amount}</p>
              <p className="mt-0.5 text-[11px] text-white/60">{inv.note}</p>
            </div>
          </Link>
        ))}
        <Link href="/invoices/new" className="flex min-h-[134px] flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-white/25 text-sm font-semibold text-white/70 hover:border-white/60 hover:text-white">
          <Plus className="h-5 w-5" /> New invoice
        </Link>
      </div>
      {shown.length === 0 && <p className="mt-3 text-sm text-white/50">{tab === "all" ? "No invoices yet." : `No ${tab} invoices.`}</p>}
    </section>
  )
}
