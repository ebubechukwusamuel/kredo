import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { confirmedTotal } from "@/lib/payments"
import { ClientPaymentPage } from "@/components/forms/client-payment-page"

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
  if (!invoice) notFound()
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

  const remainingBalance = Math.max(invoice.total - paid, 0)

  return (
    <ClientPaymentPage
      invoice={{
        number: invoice.number,
        amount: invoice.amount,
        total: invoice.total,
        depositAmount: invoice.depositAmount || invoice.total * 0.5,
        remainingBalance,
        depositPaid: invoice.depositPaid,
        status: invoice.status,
        currency: invoice.currency,
        items: invoice.items.map((i) => ({
          description: i.description,
          quantity: i.quantity,
          rate: i.rate,
          amount: i.amount,
        })),
        terms: invoice.terms,
        notes: invoice.notes,
        tax: invoice.tax,
        paid,
        awaitingConfirmation: invoice.payments.some((p) => p.status === "PENDING"),
        issuedOn: (invoice.issuedDate || invoice.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
        dueOn: invoice.dueDate ? invoice.dueDate.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : null,
        template: invoice.template || user.invoiceTemplate,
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
        brandColor: invoice.color || user.brandColor || "#2F5BFF",
        logoUrl: user.logoUrl,
        bankName: user.bankName,
        bankAccountName: user.bankAccountName,
        bankAccountNumber: user.bankAccountNumber,
        email: user.email || "",
        phone: user.phone || "",
        address: user.address || "",
        company: user.company || "",
      }}
      invoiceId={id}
    />
  )
}
