export function formatMoney(amount: number, currency?: string | null) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(amount)
}
