"use client"

import { useState, useTransition } from "react"
import { Check, ReceiptText } from "lucide-react"
import { saveTemplate } from "@/app/actions/invoice-design"
import { BRAND_SWATCHES, INVOICE_TEMPLATES, toTemplate, type InvoiceData } from "@/lib/invoice-templates"
import { InvoiceDocument, type ProposalContent } from "./invoice-document"

const SAMPLE_PROPOSAL: ProposalContent = {
  title: "Website redesign",
  body: "Project overview\nA fresh, mobile friendly website for your business.\n\nDeliverables\n- Design\n- Development and launch\n\nTimeline: 3 weeks",
}

/** One template and colour for invoices, proposals and receipts. */
export function TemplatePicker({ data, template, color }: { data: InvoiceData; template: string; color: string }) {
  const [chosen, setChosen] = useState(toTemplate(template))
  const [hex, setHex] = useState(color)
  const [saved, setSaved] = useState({ template: toTemplate(template), color })
  const [view, setView] = useState<"invoice" | "proposal">("invoice")
  const [message, setMessage] = useState("")
  const [pending, start] = useTransition()
  const changed = saved.template !== chosen || saved.color !== hex
  const proposal = view === "proposal" ? SAMPLE_PROPOSAL : undefined

  const save = () =>
    start(async () => {
      setMessage("")
      try {
        await saveTemplate({ template: chosen, color: hex })
        setSaved({ template: chosen, color: hex })
        setMessage("Saved. Your invoices, proposals and receipts now use this.")
      } catch {
        setMessage("That did not save. Please try again.")
      }
    })

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-semibold text-white">Template</p>
        <div className="design-strip">
          {INVOICE_TEMPLATES.map((t) => (
            <button key={t.id} type="button" aria-pressed={chosen === t.id} onClick={() => { setChosen(t.id); setMessage("") }} className="design-thumb">
              <span className="design-thumb-page" aria-hidden>
                <span className="design-thumb-scale">
                  <InvoiceDocument data={data} template={t.id} color={hex} />
                </span>
                {chosen === t.id && <span className="design-thumb-check"><Check className="h-3.5 w-3.5" /></span>}
              </span>
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-white">Your colour</p>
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
        <button type="button" disabled={pending || !changed} onClick={save} className="h-11 rounded-full bg-[#2F5BFF] px-6 text-sm font-semibold text-white disabled:opacity-50">
          {pending ? "Saving..." : changed ? "Use this template" : "In use"}
        </button>
        <a href="/api/receipt/sample" target="_blank" rel="noreferrer" onClick={() => changed && setMessage("Tap Use this template first, then open the sample receipt.")} className="flex h-11 items-center gap-2 rounded-full bg-white/[0.08] px-5 text-sm font-semibold text-white">
          <ReceiptText className="h-4 w-4" /> Sample receipt
        </a>
        <p role="status" className="text-sm text-emerald-300">{message}</p>
      </div>

      <div role="tablist" aria-label="Preview" className="flex gap-2">
        {(["invoice", "proposal"] as const).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className="h-10 rounded-full bg-white/[0.07] px-5 text-sm font-semibold capitalize text-white/70 aria-selected:bg-white aria-selected:text-black">{v}</button>
        ))}
      </div>
      <div className="design-preview">
        <InvoiceDocument data={proposal ? { ...data, number: "" } : data} template={chosen} color={hex} proposal={proposal} />
      </div>
    </div>
  )
}
