"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle, Download, Paperclip } from "lucide-react"
import { confirmPayment } from "@/app/actions/invoice"
import { rejectPayment } from "@/app/actions/payments"
import { formatMoney } from "@/lib/money"

type Item = { id: string; amount: number; status: string; label: string; date: string; note: string | null; proof: boolean }

const DEFAULT_NOTE = "We have not received this payment yet. Please check and send your proof again."
const chip = "flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"

export function PaymentList({ payments, currency }: { payments: Item[]; currency: string }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [note, setNote] = useState(DEFAULT_NOTE)
  const router = useRouter()

  async function run(id: string, work: () => Promise<unknown>) {
    setBusy(id)
    try {
      await work()
      setRejecting(null)
      router.refresh()
    } catch {
      alert("That did not work. Refresh the page and try again.")
    }
    setBusy(null)
  }

  return (
    <section className="app-panel rounded-2xl p-4 sm:p-5">
      <h2 className="mb-3 font-heading text-base font-bold text-white">Payments</h2>
      <ul className="space-y-3">
        {payments.map((p) => (
          <li key={p.id} className={`rounded-2xl p-3 ${p.status === "PENDING" ? "border border-amber-400/30 bg-amber-400/[0.07]" : "bg-white/[0.04]"}`}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-white">
                {p.label}
                <span className="block text-xs font-normal text-white/45">
                  {p.status === "PENDING" ? "Reported" : p.status === "CONFIRMED" ? "Confirmed" : "Not found"}, {p.date}
                </span>
              </p>
              <p className={`text-base font-bold ${p.status === "CONFIRMED" ? "text-emerald-300" : p.status === "PENDING" ? "text-amber-300" : "text-white/40 line-through"}`}>
                {formatMoney(p.amount, currency)}
              </p>
            </div>
            {p.status === "REJECTED" && p.note && <p className="mt-2 text-xs text-white/45">Your note: {p.note}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {p.proof && (
                <a href={`/api/proof/${p.id}`} target="_blank" className={`${chip} bg-white/10 text-white`}><Paperclip className="h-3.5 w-3.5" /> See proof</a>
              )}
              {p.status === "CONFIRMED" && (
                <a href={`/api/receipt/${p.id}`} target="_blank" className={`${chip} bg-white/10 text-white`}><Download className="h-3.5 w-3.5" /> Receipt</a>
              )}
              {p.status === "PENDING" && rejecting !== p.id && (
                <>
                  <button
                    type="button"
                    disabled={busy === p.id}
                    onClick={() => confirm("Is this money in your bank account? This sends the client a receipt.") && run(p.id, () => confirmPayment(p.id))}
                    className={`${chip} bg-emerald-500 text-black disabled:opacity-60`}
                  >
                    <CheckCircle className="h-3.5 w-3.5" /> {busy === p.id ? "Confirming..." : "Money received"}
                  </button>
                  <button type="button" disabled={busy === p.id} onClick={() => { setRejecting(p.id); setNote(DEFAULT_NOTE) }} className={`${chip} bg-white/10 text-white`}>Not found</button>
                </>
              )}
            </div>
            {rejecting === p.id && (
              <div className="mt-3 space-y-2">
                <label className="block text-xs font-semibold text-white/60">
                  Note to your client
                  <textarea value={note} maxLength={500} rows={3} onChange={(e) => setNote(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-white/[0.05] p-3 text-sm text-white outline-none focus:border-[#2F5BFF]" />
                </label>
                <div className="flex gap-2">
                  <button type="button" disabled={busy === p.id} onClick={() => run(p.id, () => rejectPayment(p.id, note))} className={`${chip} bg-amber-400 text-black disabled:opacity-60`}>{busy === p.id ? "Sending..." : "Send to client"}</button>
                  <button type="button" onClick={() => setRejecting(null)} className={`${chip} bg-white/10 text-white`}>Cancel</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
