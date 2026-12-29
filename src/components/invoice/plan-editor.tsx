"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Plus, Trash2 } from "lucide-react"
import { savePlan } from "@/app/actions/payments"
import { formatMoney } from "@/lib/money"
import { cleanPlan, defaultPlan, MAX_STAGES, schedule, type Stage } from "@/lib/plan"

const input = "h-11 w-full min-w-0 rounded-xl border border-white/10 bg-white/[0.05] px-3 text-sm text-white outline-none focus:border-[#2F5BFF]"

type Row = { key: number; label: string; percent: string; due: string }
const toRows = (plan: Stage[]) => plan.map((s, i) => ({ key: i, label: s.label, percent: String(s.percent), due: s.due ?? "" }))
const toPlan = (rows: Row[]) => rows.map((r) => ({ label: r.label, percent: Number(r.percent), due: r.due || null }))

/** Deposit then balance, or named stages. Reports the stages as the user types. */
export function PlanEditor({ initial, total, currency, onChange }: { initial: Stage[]; total: number; currency: string; onChange: (plan: Stage[]) => void }) {
  const [rows, setRows] = useState<Row[]>(toRows(initial))
  const simple = rows.length <= 2 && ["Deposit", "Full payment"].includes(rows[0]?.label)
  const [mode, setMode] = useState<"deposit" | "stages">(simple ? "deposit" : "stages")

  const apply = (next: Row[]) => {
    setRows(next)
    onChange(toPlan(next))
  }
  const edit = (key: number, change: Partial<Row>) => apply(rows.map((r) => (r.key === key ? { ...r, ...change } : r)))
  const setDeposit = (value: string) => {
    const percent = Number(value)
    const next = toRows(defaultPlan(percent || 50)).map((r, i) => ({ ...r, due: rows[i]?.due ?? "" }))
    if (value !== String(percent) || !(percent > 0 && percent <= 100)) next[0].percent = value
    apply(next)
  }
  const choose = (next: "deposit" | "stages") => {
    setMode(next)
    if (next === "deposit") apply(toRows(defaultPlan()))
    else apply(toRows([{ label: "Stage 1", percent: 40, due: null }, { label: "Stage 2", percent: 30, due: null }, { label: "Stage 3", percent: 30, due: null }]))
  }

  const sum = rows.reduce((n, r) => n + (Number(r.percent) || 0), 0)
  const valid = cleanPlan(toPlan(rows))
  const amounts = valid ? schedule({ plan: valid, total }, 0).stages.map((s) => s.amount) : []

  return (
    <div className="space-y-3">
      <div className="flex gap-2" role="group" aria-label="How the client pays">
        {([["deposit", "Deposit and balance"], ["stages", "Stages"]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => choose(id)} className="h-11 flex-1 rounded-full bg-white/[0.06] px-4 text-sm font-semibold text-white/70 aria-pressed:bg-[#2F5BFF] aria-pressed:text-white sm:flex-none">
            {label}
          </button>
        ))}
      </div>

      {mode === "deposit" && (
        <label className="block max-w-40 text-xs font-semibold text-white/60">
          Deposit (%)
          <input type="number" min="1" max="100" step="1" inputMode="numeric" value={rows[0]?.percent ?? ""} onChange={(e) => setDeposit(e.target.value)} className={`${input} mt-1`} />
        </label>
      )}

      {rows.map((row, i) => (
        <div key={row.key} className="grid grid-cols-[1fr_5rem_auto] items-end gap-2 rounded-2xl bg-white/[0.03] p-3 sm:grid-cols-[1fr_5rem_11rem_auto]">
          {mode === "stages" ? (
            <>
              <label className="text-xs font-semibold text-white/60">Stage name<input value={row.label} maxLength={40} onChange={(e) => edit(row.key, { label: e.target.value })} className={`${input} mt-1`} /></label>
              <label className="text-xs font-semibold text-white/60">Share (%)<input type="number" min="0" max="100" step="any" inputMode="decimal" value={row.percent} onChange={(e) => edit(row.key, { percent: e.target.value })} className={`${input} mt-1`} /></label>
            </>
          ) : (
            <p className="col-span-2 self-center text-sm font-semibold text-white">{row.label}<span className="ml-2 text-white/45">{row.percent}%</span></p>
          )}
          <label className="col-span-2 row-start-2 text-xs font-semibold text-white/60 sm:col-span-1 sm:row-start-auto">Due date (optional)<input type="date" value={row.due} onChange={(e) => edit(row.key, { due: e.target.value })} className={`${input} mt-1`} /></label>
          <div className="flex min-w-11 flex-col items-end justify-center gap-1 self-center">
            {amounts[i] !== undefined && total > 0 && <span className="whitespace-nowrap text-xs font-bold text-white">{formatMoney(amounts[i], currency)}</span>}
            {mode === "stages" && rows.length > 2 && (
              <button type="button" aria-label={`Remove ${row.label}`} onClick={() => apply(rows.filter((r) => r.key !== row.key))} className="flex h-9 w-9 items-center justify-center rounded-lg text-white/50 hover:text-red-300">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ))}

      {mode === "stages" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {rows.length < MAX_STAGES && (
            <button type="button" onClick={() => apply([...rows, { key: Date.now(), label: `Stage ${rows.length + 1}`, percent: "", due: "" }])} className="flex h-10 items-center gap-1.5 rounded-full bg-white/[0.06] px-4 text-sm font-semibold text-white">
              <Plus className="h-4 w-4" /> Add stage
            </button>
          )}
          <p className={`text-sm font-semibold ${valid ? "text-emerald-300" : "text-amber-300"}`}>Total {Math.round(sum * 100) / 100}% of 100%</p>
        </div>
      )}
    </div>
  )
}

/** Changes the stages of an invoice that nobody has paid towards yet. */
export function PlanPanel({ invoiceId, initial, total, currency }: { invoiceId: string; initial: Stage[]; total: number; currency: string }) {
  const [plan, setPlan] = useState(initial)
  const [message, setMessage] = useState({ ok: true, text: "" })
  const [pending, start] = useTransition()
  const router = useRouter()
  const save = () =>
    start(async () => {
      const result = await savePlan(invoiceId, plan)
      setMessage({ ok: result.ok, text: result.ok ? "Saved. Your client sees these stages." : result.error })
      if (result.ok) router.refresh()
    })
  return (
    <div className="space-y-3">
      <PlanEditor initial={initial} total={total} currency={currency} onChange={(next) => { setPlan(next); setMessage({ ok: true, text: "" }) }} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={pending} onClick={save} className="h-11 rounded-full bg-[#2F5BFF] px-5 text-sm font-semibold text-white disabled:opacity-60">Save stages</button>
        <p role="status" className={`text-sm ${message.ok ? "text-emerald-300" : "text-amber-300"}`}>{message.text}</p>
      </div>
    </div>
  )
}
