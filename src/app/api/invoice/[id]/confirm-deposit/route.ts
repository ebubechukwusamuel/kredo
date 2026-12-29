import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { confirmedTotal } from "@/lib/payments"
import { schedule } from "@/lib/plan"
import { pushToUser } from "@/lib/push"
import { sendEmail, paymentPendingNotificationEmail, getBaseUrl } from "@/lib/email"

const MAX_PROOF_BYTES = 4 * 1024 * 1024
const MAX_REPORTS = 20

// Judge the file by what is inside it, not by its name
function proofType(bytes: Uint8Array) {
  const head = Buffer.from(bytes.slice(0, 12))
  if (head.subarray(0, 4).toString() === "%PDF") return "application/pdf"
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg"
  if (head.subarray(1, 4).toString() === "PNG") return "image/png"
  if (head.subarray(0, 4).toString() === "RIFF" && head.subarray(8, 12).toString() === "WEBP") return "image/webp"
  return null
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await props.params
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { user: true, client: { select: { name: true } }, payments: true },
    })
    if (!invoice || invoice.user.suspendedAt) return fail("Invoice not found", 404)
    if (invoice.status === "PAID" || invoice.status === "CANCELLED") return fail("This invoice is closed", 409)
    // One open report at a time, so repeat taps cannot flood the freelancer
    if (invoice.payments.some((p) => p.status === "PENDING")) return fail("Your last payment is still being checked.", 409)
    if (invoice.payments.length >= MAX_REPORTS) return fail("Please contact the sender of this invoice directly.", 429)

    const file = (await req.formData().catch(() => null))?.get("proof")
    if (!file || typeof file === "string" || !file.size) return fail("Please add a screenshot or PDF of your payment.", 400)
    if (file.size > MAX_PROOF_BYTES) return fail("That file is too big. The limit is 4 MB.", 400)
    const data = new Uint8Array(await file.arrayBuffer())
    const type = proofType(data)
    if (!type) return fail("Please send a photo, screenshot or PDF.", 400)

    const { next, due } = schedule(invoice, confirmedTotal(invoice.payments))
    if (!next || due <= 0.01) return fail("Nothing left to pay", 409)

    await prisma.payment.create({
      data: {
        invoiceId: id,
        amount: due,
        method: "bank_transfer",
        stageLabel: next.label,
        status: "PENDING",
        proof: { create: { name: file.name.slice(-150) || "proof", type, data } },
      },
    })

    const clientName = invoice.client?.name || "A client"
    const amount = formatMoney(due, invoice.currency)
    try {
      const { subject, html } = paymentPendingNotificationEmail({
        clientName,
        amount,
        stage: next.label,
        invoiceNumber: invoice.number,
        invoiceLink: `${getBaseUrl()}/invoices/${id}`,
      })
      await sendEmail({ to: invoice.user.email, subject, html, fromName: "Kredo" })
    } catch (e) {
      console.error("[PAYMENT REPORT EMAIL] Failed:", e)
    }
    await pushToUser(invoice.userId, {
      title: "A payment to check",
      body: `${clientName} says they paid ${amount} on ${invoice.number}.`,
      url: `/invoices/${id}`,
    })

    return NextResponse.json({ success: true })
  } catch (e) {
    console.error("[PAYMENT REPORT ERROR]", e)
    return fail("Something went wrong", 500)
  }
}
