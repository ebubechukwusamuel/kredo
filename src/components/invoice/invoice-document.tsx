import type { CSSProperties } from "react"
import { formatMoney } from "@/lib/money"
import { toTemplate, type InvoiceData } from "@/lib/invoice-templates"
import "./invoice.css"

// Text colour that stays readable on top of the brand colour
function textOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return r * 0.299 + g * 0.587 + b * 0.114 > 160 ? "#111111" : "#ffffff"
}

/** A proposal uses the same designs as an invoice, with written content in place of the item table. */
export type ProposalContent = { title: string; body: string | null }

export function InvoiceDocument({ data, template, color, qr, proposal }: { data: InvoiceData; template: string; color: string; qr?: string; proposal?: ProposalContent }) {
  const { from, to, bank } = data
  const money = (n: number) => formatMoney(n, data.currency)
  const balance = Math.max(data.total - data.paid, 0)
  const fullyPaid = data.total > 0 && balance < 0.01
  const style = { "--c": color, "--on": textOn(color) } as CSSProperties
  const contact = [from.email, from.phone, from.address].filter(Boolean)

  return (
    <div className="inv-wrap">
      <article className={`inv t-${toTemplate(template)}${proposal ? " is-proposal" : ""}`} style={style}>
        <div className="inv-deco" aria-hidden><i /><i /><i /></div>

        <header className="inv-head">
          <div className="inv-brand">
            {from.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={from.logoUrl} alt={from.name} />
            ) : (
              <span className="inv-brand-name">{from.name}</span>
            )}
            {(from.logoUrl || (from.company && from.company !== from.name)) && <span className="inv-brand-sub">{from.logoUrl ? from.name : from.company}</span>}
          </div>
          <h2 className="inv-title">{proposal ? "Proposal" : "Invoice"}</h2>
          <dl className="inv-meta">
            {data.number && <div><dt>Number</dt><dd>{data.number}</dd></div>}
            <div><dt>{proposal ? "Date" : "Issued"}</dt><dd>{data.date}</dd></div>
            {data.due && <div><dt>Due</dt><dd>{data.due}</dd></div>}
          </dl>
        </header>

        <section className="inv-parties">
          {([["From", from], [proposal ? "Prepared for" : "Bill to", to]] as const).map(([label, p]) => (
            <div key={label}>
              <h3>{label}</h3>
              <p className="inv-party">{p.name}</p>
              {[p.company === p.name ? null : p.company, p.email, p.phone, p.address].filter(Boolean).map((line, i) => <p key={i}>{line}</p>)}
            </div>
          ))}
        </section>

        {proposal ? (
          <>
            <section className="inv-body">
              <h4>{proposal.title}</h4>
              {proposal.body && <p className="inv-pre">{proposal.body}</p>}
            </section>
            {data.total > 0 && (
              <section className="inv-sum">
                <p className="inv-total"><span>Total investment</span><span>{money(data.total)}</span></p>
              </section>
            )}
          </>
        ) : (
          <>
            <table className="inv-items">
              <thead>
                <tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>
              </thead>
              <tbody>
                {data.items.map((item, i) => (
                  <tr key={i}>
                    <td>{item.description}</td>
                    <td>{item.quantity}</td>
                    <td>{money(item.rate)}</td>
                    <td>{money(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <section className="inv-sum">
              <p><span>Subtotal</span><span>{money(data.subtotal)}</span></p>
              {data.tax > 0 && <p><span>Tax</span><span>{money(data.tax)}</span></p>}
              <p className="inv-total"><span>Total</span><span>{money(data.total)}</span></p>
              {data.paid > 0 && <p><span>Paid</span><span>{money(data.paid)}</span></p>}
              {data.paid > 0 && <p className="inv-balance"><span>{fullyPaid ? "Paid in full" : "Balance due"}</span><span>{money(balance)}</span></p>}
            </section>

            <section className="inv-extra">
              {!fullyPaid && bank.name && (
                <div>
                  <h3>Payment details</h3>
                  <p>{bank.name}</p>
                  <p>{bank.accountName}</p>
                  <p className="inv-strong">{bank.accountNumber}</p>
                </div>
              )}
              {data.notes && <div><h3>Notes</h3><p className="inv-pre">{data.notes}</p></div>}
              {data.terms && <div><h3>Terms</h3><p className="inv-pre">{data.terms}</p></div>}
              {qr && (
                <div className="inv-qr">
                  <h3>Scan to pay online</h3>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qr} alt="QR code for online payment" />
                </div>
              )}
            </section>
          </>
        )}

        <footer className="inv-foot">
          <strong>{proposal ? "Thank you for the opportunity" : "Thank you for your business"}</strong>
          <span>{contact.map((c, i) => <span key={i}>{c}</span>)}</span>
        </footer>
      </article>
    </div>
  )
}
