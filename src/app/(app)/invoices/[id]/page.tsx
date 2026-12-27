import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { Button } from "@/components/ui/button"
import { InvoiceActions } from "@/components/forms/invoice-actions"
import { ConfirmPaymentButton } from "@/components/forms/confirm-payment-button"
import { ArrowLeft, Calendar, DollarSign, Receipt } from "lucide-react"
import { PrintPdfButton } from "@/components/print-pdf-button"
import QRCode from "qrcode"
import { PrintDocument, PrintInvoiceBody } from "@/components/print-document"
import { confirmedTotal } from "@/lib/payments"

const statusLabels: Record<string, string> = {
  DRAFT: "Draft",
  SENT: "Sent",
  VIEWED: "Viewed",
  PARTIAL: "Partially Paid",
  PAID: "Paid",
  OVERDUE: "Overdue",
  CANCELLED: "Cancelled",
}

const statusStyles: Record<string, string> = {
  DRAFT: "border border-white/10 bg-white/5 text-white/45",
  SENT: "border border-blue-500/20 bg-blue-500/10 text-blue-300",
  VIEWED: "border border-yellow-500/20 bg-yellow-500/10 text-yellow-300",
  PARTIAL: "border border-orange-500/20 bg-orange-500/10 text-orange-300",
  PAID: "border border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
  OVERDUE: "border border-red-500/20 bg-red-500/10 text-red-300",
  CANCELLED: "border border-white/10 bg-white/5 text-white/45",
}

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(amount)
}

export default async function InvoiceDetailPage(
  props: PageProps<"/invoices/[id]">,
) {
  const { id } = await props.params
  const session = await auth()
  if (!session?.user) redirect("/login")

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      phone: true,
      company: true,
      address: true,
      brandName: true,
      brandColor: true,
      logoUrl: true,
      bankName: true,
      bankAccountName: true,
      bankAccountNumber: true,
      slug: true,
    },
  })

  const invoice = await prisma.invoice.findFirst({
    where: { id, userId: session.user.id },
    include: {
      client: { select: { id: true, name: true, email: true, company: true, phone: true, address: true } },
      items: true,
      payments: true,
    },
  })

  if (!invoice) notFound()

  const brandName = user?.brandName || user?.name || "Freelancer"
  const brandColor = user?.brandColor || "#e85d3a"

  const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://kredo-gray.vercel.app"
  const paymentUrl = `${siteUrl}/${user?.slug || "freelancer"}/invoice/${id}`
  const qrDataUrl = await QRCode.toDataURL(paymentUrl, { width: 160, margin: 0, color: { dark: "#000000", light: "#ffffff" } })

  return (
    <div className="page-shell page-stack max-w-6xl">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/invoices">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="page-title">
                {invoice.number}
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${
                  statusStyles[invoice.status]
                }`}
              >
                {statusLabels[invoice.status]}
              </span>
            </div>
            <p className="page-description">
              For{" "}
              <Link
                href={`/clients/${invoice.client.id}`}
                className="font-semibold text-orange-300 underline-offset-4 hover:underline"
              >
                {invoice.client.name}
              </Link>
              {invoice.client.company ? ` — ${invoice.client.company}` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="metric-card">
          <p className="flex items-center gap-2 text-xs font-bold text-white/42 uppercase tracking-wider">
            <DollarSign className="h-4 w-4 text-orange-300" />
            Total
          </p>
          <p className="mt-2 text-2xl font-bold text-white">
            {invoice.currency} {invoice.total.toFixed(2)}
          </p>
        </div>
        <div className="metric-card">
          <p className="flex items-center gap-2 text-xs font-bold text-white/42 uppercase tracking-wider">
            <Receipt className="h-4 w-4 text-orange-300" />
            Subtotal
          </p>
          <p className="mt-2 text-lg font-bold text-white">
            {invoice.currency} {invoice.amount.toFixed(2)}
          </p>
        </div>
        <div className="metric-card">
          <p className="text-xs font-bold text-white/42 uppercase tracking-wider">
            Tax
          </p>
          <p className="mt-2 text-lg font-bold text-white">
            {invoice.currency} {invoice.tax.toFixed(2)}
          </p>
        </div>
        <div className="metric-card">
          <p className="flex items-center gap-2 text-xs font-bold text-white/42 uppercase tracking-wider">
            <Calendar className="h-4 w-4 text-orange-300" />
            Due Date
          </p>
          <p className="mt-2 text-sm font-semibold text-white">
            {invoice.dueDate
              ? invoice.dueDate.toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })
              : "Not set"}
          </p>
        </div>
      </div>

      <div className="list-shell">
        <div className="border-b border-white/[0.06] bg-white/[0.03] px-4 py-3">
          <p className="text-xs font-bold text-white/42 uppercase tracking-wider">
            Line Items
          </p>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {invoice.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between px-4 py-3"
            >
              <div className="flex-1">
                <p className="text-sm font-medium text-white">{item.description}</p>
                <p className="text-xs text-white/42">
                  {item.quantity} &times; {invoice.currency}{" "}
                  {item.rate.toFixed(2)}
                </p>
              </div>
              <p className="text-sm font-bold text-white">
                {invoice.currency} {item.amount.toFixed(2)}
              </p>
            </div>
          ))}
        </div>
        <div className="border-t border-white/[0.06] bg-white/[0.02] px-4 py-3">
          <div className="ml-auto w-60 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-white/45">Subtotal</span>
              <span>
                {invoice.currency} {invoice.amount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/45">Tax</span>
              <span>
                {invoice.currency} {invoice.tax.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-2 font-bold text-white">
              <span>Total</span>
              <span>
                {invoice.currency} {invoice.total.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {invoice.payments.length > 0 && (
        <div className="list-shell">
          <div className="border-b border-white/[0.06] bg-white/[0.03] px-4 py-3">
            <p className="text-xs font-bold text-white/42 uppercase tracking-wider">
              Payments
            </p>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {invoice.payments.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <div>
                    <p className="text-sm">
                      {payment.date.toLocaleDateString()}
                    </p>
                    {payment.reference && (
                      <p className="text-xs text-white/42">
                        Ref: {payment.reference}
                      </p>
                    )}
                  </div>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    payment.status === "CONFIRMED"
                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                  }`}>
                    {payment.status === "CONFIRMED" ? "Confirmed" : "Pending"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <p className={`text-sm font-medium ${
                    payment.status === "CONFIRMED" ? "text-green-600" : "text-amber-600"
                  }`}>
                    +{invoice.currency} {payment.amount.toFixed(2)}
                  </p>
                  {payment.status === "PENDING" && (
                    <ConfirmPaymentButton paymentId={payment.id} />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {invoice.notes && (
        <div className="detail-card">
          <p className="text-xs font-bold text-white/42 uppercase tracking-wider mb-2">
            Notes
          </p>
          <p className="text-sm leading-6 text-white/65 whitespace-pre-wrap">{invoice.notes}</p>
        </div>
      )}

      <div className="flex gap-3 no-print">
        <InvoiceActions
          invoiceId={invoice.id}
          status={invoice.status}
        />
        <PrintPdfButton />
      </div>

      <PrintDocument
        kind="Invoice"
        reference={invoice.number}
        date={(invoice.issuedDate || invoice.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
        color={brandColor}
        logoUrl={user?.logoUrl}
        from={{ name: brandName, lines: [user?.company, user?.email, user?.phone, user?.address] }}
        to={{ name: invoice.client.name, lines: [invoice.client.company, invoice.client.email, invoice.client.phone, invoice.client.address] }}
      >
        <PrintInvoiceBody
          items={invoice.items}
          currency={invoice.currency}
          subtotal={invoice.amount}
          tax={invoice.tax}
          total={invoice.total}
          paid={confirmedTotal(invoice.payments)}
          bank={{ name: user?.bankName, accountName: user?.bankAccountName, accountNumber: user?.bankAccountNumber }}
          notes={invoice.notes}
          terms={invoice.terms}
        />
        <div style={{ marginTop: 18, breakInside: "avoid" }}>
          <div style={{ fontSize: 10, color: "#6b6b6b", marginBottom: 4 }}>Scan to view and pay online</div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrDataUrl} alt="QR code for online payment" style={{ width: 96, height: 96 }} />
        </div>
      </PrintDocument>
    </div>
  )
}
