"use client"

import { useState, useTransition } from "react"
import { Check, Printer } from "lucide-react"
import { saveInvoiceDesign } from "@/app/actions/invoice-design"
import { BRAND_SWATCHES, INVOICE_TEMPLATES, toTemplate, type InvoiceData } from "@/lib/invoice-templates"
import { InvoiceDocument, type ProposalContent } from "./invoice-document"

/** Pick a template and brand colour with a live preview. With an invoiceId the choice can apply to that invoice alone. */
export function DesignPicker({ data, template, color, qr, invoiceId, proposal }: { data: InvoiceData; template: string; color: string; qr?: string; invoiceId?: string; proposal?: ProposalContent }) {
  const [chosen, setChosen] = useState(toTemplate(template))
  const [hex, setHex] = useState(color)
  const [message, setMessage] = useState("")
  const [pending, start] = useTransition()

  const save = (scope: "invoice" | "default") =>
    start(async () => {
      setMessage("")
      try {
        await saveInvoiceDesign({ template: chosen, color: hex, scope, invoiceId })
        setMessage(scope === "default" ? "Saved. Your invoices and proposals use this design." : "Saved for this invoice. Your client sees this design.")
      } catch {
        setMessage("That did not save. Please try again.")
      }
    })

  return (
    <div className="space-y-4">
      <div className="no-print space-y-4">
        <div>
          <p className="mb-2 text-sm font-semibold text-white">Template</p>
          <div className="design-strip">
            {INVOICE_TEMPLATES.map((t) => (
              <button key={t.id} type="button" aria-pressed={chosen === t.id} onClick={() => { setChosen(t.id); setMessage("") }} className="design-thumb">
                <span className="design-thumb-page" aria-hidden>
                  <span className="design-thumb-scale">
                    <InvoiceDocument data={data} template={t.id} color={hex} proposal={proposal} />
                  </span>
                  {chosen === t.id && <span className="design-thumb-check"><Check className="h-3.5 w-3.5" /></span>}
                </span>
                <span>{t.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-white">Brand colour</p>
          <div className="flex flex-wrap items-center gap-2.5">
            {BRAND_SWATCHES.map((s) => (
              <button key={s} type="button" aria-label={`Use colour ${s}`} aria-pressed={hex.toLowerCase() === s.toLowerCase()} onClick={() => { setHex(s); setMessage("") }} className="h-9 w-9 rounded-full border border-white/25 aria-pressed:ring-2 aria-pressed:ring-white aria-pressed:ring-offset-2 aria-pressed:ring-offset-[#1c1d21]" style={{ background: s }} />
            ))}
            <label className="flex h-9 cursor-pointer items-center gap-2 rounded-full bg-white/[0.07] pl-1.5 pr-3 text-xs font-semibold text-white/80">
              <input type="color" value={hex} onChange={(e) => { setHex(e.target.value); setMessage("") }} className="design-color" />
              Your own colour
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {invoiceId && (
            <button type="button" disabled={pending} onClick={() => save("invoice")} className="h-11 rounded-full bg-[#2F5BFF] px-5 text-sm font-semibold text-white disabled:opacity-60">
              Use for this invoice
            </button>
          )}
          <button type="button" disabled={pending} onClick={() => save("default")} className={`h-11 rounded-full px-5 text-sm font-semibold disabled:opacity-60 ${invoiceId ? "bg-white/[0.08] text-white" : "bg-[#2F5BFF] text-white"}`}>
            {invoiceId ? "Make it my default" : "Save as my default"}
          </button>
          {(invoiceId || proposal) && (
            <button type="button" onClick={() => window.print()} className="flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-black">
              <Printer className="h-4 w-4" /> Print / PDF
            </button>
          )}
          <p role="status" className="text-sm text-emerald-300">{message}</p>
        </div>
      </div>

      <div className="design-preview no-print">
        <InvoiceDocument data={data} template={chosen} color={hex} qr={qr} proposal={proposal} />
      </div>

      {(invoiceId || proposal) && (
        <div className="print-only inv-print">
          <InvoiceDocument data={data} template={chosen} color={hex} qr={qr} proposal={proposal} />
        </div>
      )}
    </div>
  )
}
