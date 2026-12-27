import type { CSSProperties, ReactNode } from "react"
import { formatMoney } from "@/lib/money"

const label: CSSProperties = { fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#6b6b6b", marginBottom: 6 }
const line: CSSProperties = { fontSize: 12, color: "#4a4a4a", lineHeight: 1.5 }

type Party = { name: string; lines: Array<string | null | undefined> }

/** White, ink-friendly page used by every printed document. Hidden on screen. */
export function PrintDocument({ kind, reference, date, color, logoUrl, from, to, children }: {
  kind: string
  reference: string
  date: string
  color: string
  logoUrl?: string | null
  from: Party
  to: Party
  children: ReactNode
}) {
  return (
    <div className="print-only" style={{ background: "#fff", color: "#111", fontSize: 13 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 24, paddingBottom: 18, borderBottom: `3px solid ${color}` }}>
        <div>
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={from.name} style={{ height: 52, display: "block" }} />
          ) : (
            <div style={{ fontSize: 24, fontWeight: 800 }}>{from.name}</div>
          )}
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ ...label, color }}>{kind}</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{reference}</div>
          <div style={line}>{date}</div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 24, margin: "22px 0 26px" }}>
        {[["From", from], ["To", to]].map(([title, party]) => (
          <div key={title as string} style={{ width: "48%" }}>
            <div style={label}>{title as string}</div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{(party as Party).name}</div>
            {(party as Party).lines.filter(Boolean).map((text, i) => (
              <div key={i} style={line}>{text}</div>
            ))}
          </div>
        ))}
      </div>
      {children}
    </div>
  )
}

export function PrintSection({ title, text }: { title: string; text?: string | null }) {
  if (!text) return null
  return (
    <div style={{ marginTop: 22 }}>
      <div style={label}>{title}</div>
      <div style={{ ...line, whiteSpace: "pre-wrap" }}>{text}</div>
    </div>
  )
}

export function PrintInvoiceBody({ items, currency, subtotal, tax, total, paid, bank, notes, terms }: {
  items: Array<{ description: string; quantity: number; rate: number; amount: number }>
  currency: string
  subtotal: number
  tax: number
  total: number
  paid: number
  bank: { name?: string | null; accountName?: string | null; accountNumber?: string | null }
  notes?: string | null
  terms?: string | null
}) {
  const cell: CSSProperties = { padding: "9px 6px", borderBottom: "1px solid #e5e5e5", textAlign: "right" }
  const first: CSSProperties = { ...cell, textAlign: "left" }
  const row: CSSProperties = { display: "flex", justifyContent: "space-between", gap: 24, padding: "3px 0" }
  const balance = Math.max(total - paid, 0)
  return (
    <>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={label}>
            <th style={first}>Description</th>
            <th style={cell}>Qty</th>
            <th style={cell}>Rate</th>
            <th style={cell}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={i}>
              <td style={first}>{item.description}</td>
              <td style={cell}>{item.quantity}</td>
              <td style={cell}>{formatMoney(item.rate, currency)}</td>
              <td style={cell}>{formatMoney(item.amount, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ width: 280, margin: "14px 0 0 auto" }}>
        <div style={row}><span>Subtotal</span><span>{formatMoney(subtotal, currency)}</span></div>
        <div style={row}><span>Tax</span><span>{formatMoney(tax, currency)}</span></div>
        <div style={{ ...row, fontWeight: 700, fontSize: 15, borderTop: "2px solid #111", marginTop: 4, paddingTop: 6 }}><span>Total</span><span>{formatMoney(total, currency)}</span></div>
        {paid > 0 && <div style={row}><span>Paid</span><span>{formatMoney(paid, currency)}</span></div>}
        <div style={{ ...row, fontWeight: 700 }}><span>{balance > 0 ? "Balance due" : "Paid in full"}</span><span>{formatMoney(balance, currency)}</span></div>
      </div>
      {balance > 0 && bank.name && (
        <div style={{ marginTop: 22, border: "1px solid #ddd", borderRadius: 8, padding: 14, breakInside: "avoid" }}>
          <div style={label}>Payment details</div>
          <div style={line}>{bank.name} &middot; {bank.accountName} &middot; <strong>{bank.accountNumber}</strong></div>
        </div>
      )}
      <PrintSection title="Notes" text={notes} />
      <PrintSection title="Terms and conditions" text={terms} />
    </>
  )
}
