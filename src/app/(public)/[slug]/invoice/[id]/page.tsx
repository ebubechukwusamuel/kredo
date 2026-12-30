import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { confirmedTotal } from "@/lib/payments"
import { paymentTerm, planOf, schedule } from "@/lib/plan"
import { defaultTerms } from "@/lib/invoice-templates"
import { ClientPaymentPage } from "@/components/forms/client-payment-page"

const share = (title: string) => {
  const description = "Open it to see the details."
  const images = [{ url: "/og-doc.jpg", width: 1200, height: 630, alt: "Your document is ready" }]
  return { title, description, robots: { index: false, follow: false }, openGraph: { title, description, images }, twitter: { card: "summary_large_image" as const, title, description, images } }
}
export const metadata: Metadata = share("Your invoice")

export default async function InvoicePaymentPage(
  props: { params: Promise<{ slug: string; id: string }> },
) {
  // The invoice id is unguessable, so the link keeps working if the link name is missing or changes.
  const { id } = await props.params

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      user: true,
      payments: true,
      items: true,
      client: { select: { name: true, email: true, company: true, phone: true, address: true } },
    },
  })
  if (!invoice || invoice.user.suspendedAt) notFound()
  const user = invoice.user
  const paid = confirmedTotal(invoice.payments)

  const request = await prisma.projectRequest.findFirst({
    where: { invoiceId: id },
  })

  const clientData = invoice.client || {
    name: request?.clientName || "Client",
    email: request?.clientEmail,
    company: request?.company,
    phone: request?.clientPhone,
    address: null,
  }

  const { stages, due } = schedule(invoice, paid)
  const color = user.brandColor || "#2F5BFF"
  const longDate = (d: Date) => d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
  // The newest report, if it was not found, carries the note the client should see
  const latest = [...invoice.payments].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]

  return (
    <ClientPaymentPage
      invoice={{
        number: invoice.number,
        amount: invoice.amount,
        total: invoice.total,
        currency: invoice.currency,
        items: invoice.items.map((i) => ({
          description: i.description,
          quantity: i.quantity,
          rate: i.rate,
          amount: i.amount,
        })),
        terms: invoice.terms || defaultTerms(paymentTerm(planOf(invoice))),
        notes: invoice.notes,
        tax: invoice.tax,
        paid,
        issuedOn: (invoice.issuedDate || invoice.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
        dueOn: invoice.dueDate ? invoice.dueDate.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : null,
        template: user.invoiceTemplate,
      }}
      client={{
        name: clientData.name,
        email: clientData.email ?? "",
        company: clientData.company ?? "",
        phone: clientData.phone ?? "",
        address: clientData.address ?? "",
      }}
      freelancer={{
        name: user.brandName || user.name || "Freelancer",
        brandColor: color,
        logoUrl: user.logoUrl,
        bankName: user.bankName,
        bankAccountName: user.bankAccountName,
        bankAccountNumber: user.bankAccountNumber,
        email: user.email || "",
        phone: user.phone || "",
        address: user.address || "",
        company: user.company || "",
      }}
      payments={{
        invoiceId: id,
        currency: invoice.currency,
        color,
        stages,
        due,
        waiting: invoice.payments.some((p) => p.status === "PENDING"),
        notFound: latest?.status === "REJECTED" ? latest.rejectNote : null,
        receipts: invoice.payments
          .filter((p) => p.status === "CONFIRMED" && p.confirmedAt)
          .sort((a, b) => a.confirmedAt!.getTime() - b.confirmedAt!.getTime())
          .map((p) => ({ id: p.id, label: p.receiptNumber || p.stageLabel || "Receipt", amount: p.amount, date: longDate(p.confirmedAt!) })),
        bank: { name: user.bankName, accountName: user.bankAccountName, accountNumber: user.bankAccountNumber },
        cancelled: invoice.status === "CANCELLED",
      }}
    />
  )
}
