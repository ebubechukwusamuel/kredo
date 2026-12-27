export function formatMoney(amount: number, currency?: string | null) {
  const code = currency || "USD"
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    // Show the naira sign rather than "NGN"
    currencyDisplay: code === "NGN" ? "narrowSymbol" : "symbol",
  }).format(amount)
}

// Adds up amounts without mixing currencies: "₦250,000.00 + $1,200.00"
export function formatTotals(rows: { amount: number; currency: string }[], fallback?: string | null) {
  const totals = new Map<string, number>()
  for (const r of rows) totals.set(r.currency, (totals.get(r.currency) ?? 0) + r.amount)
  if (totals.size === 0) return formatMoney(0, fallback)
  return [...totals].map(([currency, amount]) => formatMoney(amount, currency)).join(" + ")
}
