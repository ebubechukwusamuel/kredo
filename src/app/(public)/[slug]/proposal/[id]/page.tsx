import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { proposalData } from "@/lib/proposal-document"
import { InvoiceDocument } from "@/components/invoice/invoice-document"
import { PrintPdfButton } from "@/components/print-pdf-button"

const share = (title: string) => {
  const description = "Open it to see the details."
  const images = [{ url: "/og-doc.jpg", width: 1200, height: 630, alt: "Your document is ready" }]
  return { title, description, robots: { index: false, follow: false }, openGraph: { title, description, images }, twitter: { card: "summary_large_image" as const, title, description, images } }
}
export const metadata: Metadata = share("Your proposal")

export default async function ClientProposalPage(props: { params: Promise<{ slug: string; id: string }> }) {
  // The proposal id is unguessable, so the link keeps working if the link name changes.
  const { id } = await props.params
  const proposal = await prisma.proposal.findUnique({ where: { id }, include: { user: true, client: true } })
  // A draft is private until it is sent
  if (!proposal || proposal.status === "DRAFT" || proposal.user.suspendedAt) notFound()

  const owner = proposal.user
  const document = (
    <InvoiceDocument
      data={proposalData(proposal, owner, proposal.client)}
      template={owner.invoiceTemplate}
      color={owner.brandColor || "#2F5BFF"}
      proposal={{ title: proposal.title, body: proposal.content }}
    />
  )

  return (
    <main className="min-h-screen bg-[#141519] px-3 py-5 sm:py-10">
      <div className="no-print mx-auto mb-4 flex max-w-[794px] justify-end">
        <PrintPdfButton />
      </div>
      <div className="no-print">{document}</div>
      <div className="print-only inv-print">{document}</div>
    </main>
  )
}
