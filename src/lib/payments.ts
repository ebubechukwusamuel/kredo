/** Sum of payments the freelancer has confirmed. */
export function confirmedTotal(payments: Array<{ status: string; amount: number }>) {
  return payments.filter((p) => p.status === "CONFIRMED").reduce((sum, p) => sum + p.amount, 0)
}

/** True once the amount covers the invoice, allowing for rounding. */
export function covers(amount: number, total: number) {
  return amount >= total - 0.01
}
