export type Stage = { label: string; percent: number; due: string | null }
export type ScheduledStage = Stage & { amount: number; paidAmount: number; paid: boolean }

export const MAX_STAGES = 6
const round = (n: number) => Math.round(n * 100) / 100

export function defaultPlan(depositPercent = 50): Stage[] {
  if (depositPercent >= 100) return [{ label: "Full payment", percent: 100, due: null }]
  return [
    { label: "Deposit", percent: depositPercent, due: null },
    { label: "Balance", percent: round(100 - depositPercent), due: null },
  ]
}

/** Checks stages from a form or the database. Returns null if they do not add up. */
export function cleanPlan(input: unknown): Stage[] | null {
  if (!Array.isArray(input) || !input.length || input.length > MAX_STAGES) return null
  const stages = input.map((s) => ({
    label: String(s?.label ?? "").trim().slice(0, 40),
    percent: round(Number(s?.percent)),
    due: typeof s?.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.due) ? s.due : null,
  }))
  if (stages.some((s) => !s.label || !(s.percent > 0))) return null
  if (Math.abs(stages.reduce((sum, s) => sum + s.percent, 0) - 100) > 0.05) return null
  return stages
}

/** The stages of an invoice. Older invoices have none saved, so they keep deposit then balance. */
export function planOf(invoice: { plan?: unknown; total: number; depositAmount?: number | null }): Stage[] {
  const saved = cleanPlan(invoice.plan)
  if (saved) return saved
  const percent = invoice.depositAmount && invoice.total > 0 ? round((invoice.depositAmount / invoice.total) * 100) : 50
  return defaultPlan(percent)
}

/** Spreads the money received over the stages, in order. */
export function schedule(invoice: { plan?: unknown; total: number; depositAmount?: number | null }, paid: number) {
  const plan = planOf(invoice)
  let used = 0
  let money = paid
  const stages: ScheduledStage[] = plan.map((stage, i) => {
    // The last stage takes what is left, so rounding never loses a kobo
    const amount = i === plan.length - 1 ? round(invoice.total - used) : round((invoice.total * stage.percent) / 100)
    used = round(used + amount)
    const paidAmount = round(Math.max(Math.min(money, amount), 0))
    money = round(money - paidAmount)
    return { ...stage, amount, paidAmount, paid: paidAmount >= amount - 0.01 }
  })
  const next = stages.find((s) => !s.paid) ?? null
  return { stages, next, due: next ? round(next.amount - next.paidAmount) : 0 }
}

/** The payment line of the terms, matching the invoice's own stages. */
export function paymentTerm(stages: Stage[]) {
  if (stages.length === 1) return "Payment is due in full."
  return `Payment is made in ${stages.length} stages: ${stages.map((s) => `${s.label} ${s.percent}%`).join(", ")}.`
}
