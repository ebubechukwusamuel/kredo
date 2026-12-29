export const INVOICE_TEMPLATES = [
  { id: "classic", name: "Classic" },
  { id: "mosaic", name: "Mosaic" },
  { id: "crimson", name: "Banner" },
  { id: "soft", name: "Soft" },
  { id: "orbit", name: "Orbit" },
  { id: "mono", name: "Corporate" },
  { id: "spine", name: "Spine" },
  { id: "swiss", name: "Swiss" },
  { id: "midnight", name: "Midnight" },
  { id: "ledger", name: "Ledger" },
  { id: "ticket", name: "Ticket" },
  { id: "wave", name: "Wave" },
  { id: "frame", name: "Frame" },
] as const

export type TemplateId = (typeof INVOICE_TEMPLATES)[number]["id"]

export const toTemplate = (value: unknown): TemplateId =>
  INVOICE_TEMPLATES.some((t) => t.id === value) ? (value as TemplateId) : "classic"

export const isHexColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)

export const BRAND_SWATCHES = ["#2F5BFF", "#4B43B0", "#C62F34", "#E4622A", "#0F8A6C", "#7A1F1F", "#B7791F", "#111111"]

export const defaultTerms = (paymentLine: string) => `1. Payment: ${paymentLine}
2. Timeline: Project delivery timeline begins after the first payment is confirmed.
3. Revisions: Up to 3 rounds of revisions are included. Additional revisions will be billed separately.
4. Cancellation: If cancelled after work has begun, payments already made are non-refundable.
5. Ownership: Full ownership and rights transfer upon final payment.`
export const DEFAULT_TERMS = defaultTerms("50% deposit is required to begin work. The balance is due on delivery.")

export type InvoiceData = {
  number: string
  date: string
  due: string | null
  currency: string
  items: Array<{ description: string; quantity: number; rate: number; amount: number }>
  subtotal: number
  tax: number
  total: number
  paid: number
  notes: string | null
  terms: string | null
  from: { name: string; logoUrl: string | null; company: string; email: string; phone: string; address: string }
  to: { name: string; company: string; email: string; phone: string; address: string }
  bank: { name: string | null; accountName: string | null; accountNumber: string | null }
}

export const SAMPLE_INVOICE: InvoiceData = {
  number: "INV-2026-0001",
  date: "December 28, 2026",
  due: "January 11, 2027",
  currency: "NGN",
  items: [
    { description: "Logo design", quantity: 1, rate: 120000, amount: 120000 },
    { description: "Brand guidelines", quantity: 1, rate: 80000, amount: 80000 },
    { description: "Website design", quantity: 2, rate: 150000, amount: 300000 },
    { description: "Social media kit", quantity: 1, rate: 50000, amount: 50000 },
  ],
  subtotal: 550000,
  tax: 0,
  total: 550000,
  paid: 0,
  notes: null,
  terms: "A 50% deposit is required to begin work. The balance is due on delivery.",
  from: { name: "Your Business", logoUrl: null, company: "", email: "you@business.com", phone: "+234 800 000 0000", address: "Kano, Nigeria" },
  to: { name: "Client Name", company: "Client Company", email: "client@email.com", phone: "", address: "Lagos, Nigeria" },
  bank: { name: "Your Bank", accountName: "Your Business", accountNumber: "0123456789" },
}
