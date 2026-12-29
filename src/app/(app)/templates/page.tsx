import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { TemplatePicker } from "@/components/invoice/design-picker"
import { SAMPLE_INVOICE } from "@/lib/invoice-templates"

export default async function TemplatesPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) redirect("/login")

  return (
    <div className="page-shell page-stack max-w-5xl">
      <div>
        <h1 className="page-title">Templates</h1>
        <p className="page-description">Pick one look and colour. It is used on your invoices, proposals and receipts.</p>
      </div>
      <TemplatePicker
        template={user.invoiceTemplate}
        color={user.brandColor || "#2F5BFF"}
        data={{
          ...SAMPLE_INVOICE,
          currency: user.currency,
          from: { name: user.brandName || user.name || "Your Business", logoUrl: user.logoUrl, company: user.company ?? "", email: user.email, phone: user.phone ?? "", address: user.address ?? "" },
        }}
      />
    </div>
  )
}
