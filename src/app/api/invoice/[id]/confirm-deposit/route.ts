import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { confirmedTotal } from "@/lib/payments"
import { sendEmail, paymentPendingNotificationEmail, getBaseUrl } from "@/lib/email"

export async function POST(
  _req: Request,
  props: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await props.params
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        user: true,
        client: { select: { name: true, email: true } },
        payments: true,
      },
    })
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 })
    }

    if (invoice.status === "PAID" || invoice.status === "CANCELLED") {
      return NextResponse.json({ error: "This invoice is closed" }, { status: 409 })
    }
    // One open claim at a time, so repeat clicks cannot flood the freelancer.
    if (invoice.payments.some((p) => p.status === "PENDING")) {
      return NextResponse.json({ success: true, message: "Already waiting for confirmation." })
    }

    const paid = confirmedTotal(invoice.payments)
    const type: "deposit" | "final" = paid > 0 ? "final" : "deposit"
    const amount = type === "final"
      ? invoice.total - paid
      : invoice.depositAmount || invoice.total * 0.5
    if (amount <= 0.01) {
      return NextResponse.json({ error: "Nothing left to pay" }, { status: 409 })
    }

    const notes = type === "final"
      ? "Final payment — pending verification"
      : "Client deposit — pending verification"

    await prisma.payment.create({
      data: {
        invoiceId: id,
        amount,
        method: "bank_transfer",
        notes,
        status: "PENDING",
      },
    })

    const reqLookup = await prisma.projectRequest.findFirst({
      where: { invoiceId: id },
    })

    const brandName = invoice.user.brandName || invoice.user.name || "Freelancer"
    const clientName = invoice.client?.name || reqLookup?.clientName || "A client"
    const projectName = reqLookup?.projectName || (invoice.client?.name ? `Invoice #${invoice.number}` : "a project")

    try {
      const paymentLabel = type === "final" ? "final payment" : "deposit"
      const { subject, html } = paymentPendingNotificationEmail({
        clientName,
        projectName,
        depositAmount: formatMoney(amount, invoice.currency),
        invoiceNumber: invoice.number,
        invoiceLink: `${getBaseUrl()}/invoices/${id}`,
        brandName,
      })
      await sendEmail({
        to: invoice.user.email,
        subject: subject.replace("claims payment", `claims ${paymentLabel}`),
        html,
        fromName: brandName,
        replyTo: invoice.user.email,
      })
      console.log(`[PENDING ${type.toUpperCase()}] Notification sent to ${invoice.user.email}`)
    } catch (e) {
      console.error(`[PENDING ${type.toUpperCase()} EMAIL] Failed:`, e)
    }

    return NextResponse.json({
      success: true,
      message: type === "final"
        ? "Final payment notification sent to freelancer for verification."
        : "Payment notification sent to freelancer for verification.",
    })
  } catch (e) {
    console.error("[CONFIRM DEPOSIT ERROR]", e)
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    )
  }
}
