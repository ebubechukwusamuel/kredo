import Link from "next/link"
import { Palette } from "lucide-react"
import { PrintPdfButton } from "@/components/print-pdf-button"
import { InvoiceDocument, type ProposalContent } from "./invoice-document"
import type { InvoiceData } from "@/lib/invoice-templates"

/** An invoice or proposal as the client sees it, ready to print. */
export function DocumentPreview(props: { data: InvoiceData; template: string; color: string; qr?: string; proposal?: ProposalContent }) {
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap gap-2.5">
        <PrintPdfButton />
        <Link href="/templates" className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#7C9BFF]">
          <Palette className="h-4 w-4" /> Change template
        </Link>
      </div>
      <div className="design-preview no-print">
        <InvoiceDocument {...props} />
      </div>
      <div className="print-only inv-print">
        <InvoiceDocument {...props} />
      </div>
    </div>
  )
}
