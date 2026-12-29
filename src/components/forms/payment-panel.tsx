"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Copy, Download, Paperclip } from "lucide-react"
import { KredoMark } from "@/components/kredo-logo"
import { shrink } from "@/components/forms/file-picker"
import { formatMoney } from "@/lib/money"
import type { ScheduledStage } from "@/lib/plan"

export type ClientPayments = {
  invoiceId: string
  currency: string
  color: string
  stages: ScheduledStage[]
  due: number
  waiting: boolean
  notFound: string | null
  receipts: { id: string; label: string; amount: number; date: string }[]
  bank: { name: string | null; accountName: string | null; accountNumber: string | null }
  cancelled: boolean
}

/** The client's side of paying: what is due, where to send it, proof, and receipts. */
export function PaymentPanel(p: ClientPayments) {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [sent, setSent] = useState(false)
  const [copied, setCopied] = useState(false)
  const router = useRouter()
  const money = (n: number) => formatMoney(n, p.currency)
  const next = p.stages.find((s) => !s.paid)
  const waiting = p.waiting || sent

  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0]
    setError("")
    if (!picked) return
    const small = await shrink(picked)
    if (small.size > 4 * 1024 * 1024) return setError("That file is too big. The limit is 4 MB.")
    setFile(small)
  }

  async function send() {
    if (!file) return setError("Add a screenshot or PDF of your payment first.")
    setBusy(true)
    setError("")
    const body = new FormData()
    body.set("proof", file)
    try {
      const res = await fetch(`/api/invoice/${p.invoiceId}/confirm-deposit`, { method: "POST", body })
      if (res.ok) {
        setSent(true)
        router.refresh()
      } else setError((await res.json().catch(() => null))?.error || "Something went wrong. Please try again.")
    } catch {
      setError("No connection. Please try again.")
    }
    setBusy(false)
  }

  const copy = () => {
    navigator.clipboard.writeText([p.bank.name, p.bank.accountName, p.bank.accountNumber].filter(Boolean).join("\n"))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left sm:p-6">
      {!next ? (
        <div className="text-center">
          <KredoMark className="mx-auto h-14 w-auto" />
          <h2 className="mt-3 text-lg font-bold text-emerald-400">Invoice Paid in Full</h2>
          <p className="text-sm text-white/50">All payments have been received. Thank you!</p>
        </div>
      ) : (
        <div>
          <p className="text-sm text-white/55">{next.label} due now</p>
          <p className="text-3xl font-bold tracking-tight text-white">{money(p.due)}</p>
        </div>
      )}

      <ol className="space-y-2" aria-label="Payment stages">
        {p.stages.map((s, i) => (
          <li key={i} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${s === next ? "bg-white/[0.08]" : "bg-white/[0.03]"}`}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.paid ? "bg-emerald-500 text-black" : "bg-white/10 text-white"}`}>
              {s.paid ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className="min-w-0 flex-1 text-sm font-semibold text-white">
              {s.label}
              <span className="block text-xs font-normal text-white/45">
                {s.paid ? "Paid" : s.due ? `Due ${new Date(s.due).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}` : `${s.percent}%`}
              </span>
            </span>
            <span className="text-sm font-bold text-white">{money(s.amount)}</span>
          </li>
        ))}
      </ol>

      {p.notFound && next && !waiting && (
        <div role="alert" className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
          <p className="font-semibold">Your last payment was not found</p>
          <p className="mt-1 whitespace-pre-wrap">{p.notFound}</p>
        </div>
      )}

      {next && !p.cancelled && (waiting ? (
        <div role="status" className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-center">
          <p className="font-semibold text-white">Waiting for confirmation</p>
          <p className="mt-1 text-sm text-white/55">Your proof was sent. Once the money is confirmed, your receipt comes by email.</p>
        </div>
      ) : (
        <>
          {p.bank.name && (
            <div className="rounded-xl border border-white/10 p-4">
              <p className="text-xs text-white/45">Send it by bank transfer to</p>
              <p className="mt-1 font-mono text-xl font-bold text-white">{p.bank.accountNumber}</p>
              <p className="text-sm text-white/70">{p.bank.accountName}, {p.bank.name}</p>
              <button type="button" onClick={copy} className="mt-3 flex h-10 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-white">
                <Copy className="h-4 w-4" /> {copied ? "Copied" : "Copy details"}
              </button>
            </div>
          )}
          <div className="space-y-3">
            <p className="text-sm font-semibold text-white">After paying, send your proof</p>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-white/25 px-4 py-4 focus-within:ring-2 focus-within:ring-white/60">
              <Paperclip className="h-5 w-5 shrink-0 text-white/60" />
              <span className="min-w-0 truncate text-sm text-white/85">{file ? file.name : "Choose a screenshot or PDF"}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={pick} className="sr-only" />
            </label>
            {error && <p role="alert" className="text-sm text-amber-300">{error}</p>}
            <button type="button" onClick={send} disabled={busy || !file} className="h-12 w-full rounded-full text-sm font-bold disabled:opacity-50" style={{ background: p.color, color: "#fff" }}>
              {busy ? "Sending..." : `Send proof for ${money(p.due)}`}
            </button>
          </div>
        </>
      ))}

      {p.receipts.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold text-white">Receipts</p>
          <ul className="space-y-2">
            {p.receipts.map((r) => (
              <li key={r.id}>
                <a href={`/api/receipt/${r.id}`} target="_blank" className="flex items-center gap-3 rounded-xl bg-white/[0.05] px-3 py-3">
                  <Download className="h-4 w-4 shrink-0 text-white/60" />
                  <span className="min-w-0 flex-1 text-sm font-semibold text-white">{r.label}<span className="block text-xs font-normal text-white/45">{r.date}</span></span>
                  <span className="text-sm font-bold text-white">{money(r.amount)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
