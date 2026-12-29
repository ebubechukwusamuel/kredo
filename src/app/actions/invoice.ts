"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { sendEmail, invoiceEmail, receiptEmail, getBaseUrl } from "@/lib/email"
import { confirmedTotal, covers } from "@/lib/payments"
import { cleanPlan, defaultPlan, schedule } from "@/lib/plan"
import { receiptPdf } from "@/lib/receipt"
import { startCountdown } from "@/lib/countdown"

function generateInvoiceNumber() {
  const year = new Date().getFullYear()
  const random = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `INV-${year}-${random}`
}

export async function createInvoice(formData: FormData) {
  const session = await auth()
  if (!session?.user) throw new Error("Not authenticated")

  const clientId = formData.get("clientId") as string
  const dueDate = formData.get("dueDate") as string
  const notes = formData.get("notes") as string
  const terms = formData.get("terms") as string
  const currency = (formData.get("currency") as string) || "USD"
  const requestId = formData.get("requestId") as string

  const descriptions = formData.getAll("description") as string[]
  const quantities = formData.getAll("quantity") as string[]
  const rates = formData.getAll("rate") as string[]

  if (!clientId) throw new Error("Client is required")

  const items = descriptions
    .map((desc, i) => ({
      description: desc,
      quantity: parseFloat(quantities[i] || "1"),
      rate: parseFloat(rates[i] || "0"),
      amount: parseFloat(quantities[i] || "1") * parseFloat(rates[i] || "0"),
    }))
    .filter((item) => item.description && item.rate > 0)

  if (items.length === 0) throw new Error("At least one line item is required")

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0)
  const taxRate = parseFloat((formData.get("tax") as string) || "0")
  const tax = subtotal * (taxRate / 100)
  const total = subtotal + tax

  const owned = await prisma.client.findFirst({ where: { id: clientId, userId: session.user.id } })
  if (!owned) throw new Error("Client not found")
  if (requestId) {
    const ownedRequest = await prisma.projectRequest.findFirst({ where: { id: requestId, userId: session.user.id } })
    if (!ownedRequest) throw new Error("Request not found")
  }

  const days = Math.round(Number(formData.get("deliveryDays")))
  const deliveryDays = days >= 1 && days <= 730 ? days : null

  const planInput = formData.get("plan") as string | null
  let plan = defaultPlan()
  if (planInput) {
    const cleaned = cleanPlan(JSON.parse(planInput))
    if (!cleaned) throw new Error("The payment stages must have names and add up to 100%")
    plan = cleaned
  }

  const number = generateInvoiceNumber()

  const invoice = await prisma.invoice.create({
    data: {
      userId: session.user.id,
      clientId,
      number,
      amount: subtotal,
      tax,
      total,
      currency,
      dueDate: dueDate ? new Date(dueDate) : null,
      notes: notes || null,
      terms: terms || null,
      status: "SENT",
      plan,
      deliveryDays,
      items: {
        create: items,
      },
    },
    include: {
      client: { select: { name: true, email: true } },
    },
  })

  if (requestId) {
    await prisma.projectRequest.update({
      where: { id: requestId },
      data: { invoiceId: invoice.id, status: "INVOICE_SENT" },
    })
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { brandName: true, name: true, brandColor: true, slug: true, email: true },
  })

  if (user && invoice.client?.email) {
    const brandName = user.brandName || user.name || "Freelancer"
    const brandColor = user.brandColor || "#2F5BFF"
    const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://kredo-gray.vercel.app"
    const paymentLink = `${siteUrl}/${user.slug || "freelancer"}/invoice/${invoice.id}`
    const first = schedule(invoice, 0).stages[0]

    const { subject, html } = invoiceEmail({
      clientName: invoice.client.name,
      invoiceNumber: invoice.number,
      invoiceTotal: formatMoney(invoice.total, invoice.currency),
      firstLabel: first.label,
      firstAmount: formatMoney(first.amount, invoice.currency),
      paymentLink,
      brandColor,
      brandName,
    })

    try {
      await sendEmail({
        to: invoice.client.email,
        subject,
        html,
        fromName: brandName,
        replyTo: user.email,
      })
    } catch (e) {
      console.error("[INVOICE EMAIL] Failed to send:", e)
    }
  }

  revalidatePath("/invoices")
  redirect("/invoices")
}

export async function updateInvoiceStatus(
  id: string,
  status: "SENT" | "PAID" | "CANCELLED" | "OVERDUE",
) {
  const session = await auth()
  if (!session?.user) throw new Error("Not authenticated")

  const existing = await prisma.invoice.findFirst({
    where: { id, userId: session.user.id },
    include: { payments: true },
  })
  if (!existing) throw new Error("Invoice not found")

  if (status === "PAID") {
    // Record the outstanding balance so the payment history and receipt add up.
    const balance = existing.total - confirmedTotal(existing.payments)
    await prisma.payment.deleteMany({ where: { invoiceId: id, status: "PENDING" } })
    if (balance > 0.01) {
      const payment = await prisma.payment.create({
        data: { invoiceId: id, amount: balance, method: "manual", status: "PENDING" },
      })
      await confirmPayment(payment.id)
      return
    }
  }

  const data: Record<string, unknown> = { status }
  if (status === "SENT") {
    data.issuedDate = new Date()
    data.paidAt = null
    // Reopening undoes a manual "Mark as Paid"; client payments are kept.
    await prisma.payment.deleteMany({ where: { invoiceId: id, method: "manual" } })
    const kept = confirmedTotal(existing.payments.filter((p) => p.method !== "manual"))
    if (kept > 0) data.status = covers(kept, existing.total) ? "PAID" : "PARTIAL"
    data.depositPaid = kept > 0
  }
  if (status === "PAID") data.paidAt = new Date()

  await prisma.invoice.updateMany({
    where: { id, userId: session.user.id },
    data,
  })

  if (status === "SENT" && (data.status === "SENT")) {
    const invoice = await prisma.invoice.findFirst({
      where: { id, userId: session.user.id },
      include: {
        client: { select: { name: true, email: true } },
      },
    })

    if (invoice?.client?.email) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { brandName: true, name: true, brandColor: true, slug: true, email: true },
      })

      if (user) {
        const brandName = user.brandName || user.name || "Freelancer"
        const brandColor = user.brandColor || "#2F5BFF"
        const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://kredo-gray.vercel.app"
        const paymentLink = `${siteUrl}/${user.slug || "freelancer"}/invoice/${invoice.id}`
        const first = schedule(invoice, 0).stages[0]

        const { subject, html } = invoiceEmail({
          clientName: invoice.client.name,
          invoiceNumber: invoice.number,
          invoiceTotal: formatMoney(invoice.total, invoice.currency),
          firstLabel: first.label,
          firstAmount: formatMoney(first.amount, invoice.currency),
          paymentLink,
          brandColor,
          brandName,
        })

        try {
          await sendEmail({
            to: invoice.client.email,
            subject,
            html,
            fromName: brandName,
            replyTo: user.email,
          })
        } catch (e) {
          console.error("[INVOICE EMAIL] Failed to send:", e)
        }
      }
    }
  }

  revalidatePath("/invoices")
  revalidatePath(`/invoices/${id}`)
}

export async function createInvoiceFromRequest({
  requestId,
  clientName,
  clientEmail,
}: {
  requestId: string
  clientName: string
  clientEmail: string
}) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Not authenticated")

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) throw new Error("User not found")

  let client = await prisma.client.findFirst({
    where: { email: clientEmail, userId: session.user.id },
  })

  if (!client) {
    client = await prisma.client.create({
      data: {
        userId: session.user.id,
        name: clientName,
        email: clientEmail,
      },
    })
  }

  redirect(`/invoices/new?clientId=${client.id}&requestId=${requestId}`)
}

export async function confirmPayment(paymentId: string) {
  const session = await auth()
  if (!session?.user) throw new Error("Not authenticated")

  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, invoice: { userId: session.user.id } },
    include: {
      invoice: {
        include: {
          client: { select: { name: true, email: true } },
          user: { select: { brandName: true, name: true, brandColor: true, email: true } },
          payments: true,
          items: true,
        },
      },
    },
  })
  if (!payment) throw new Error("Payment not found")
  if (payment.status !== "PENDING") throw new Error("Payment already confirmed")

  const invoice = payment.invoice
  const paidSoFar = confirmedTotal(invoice.payments) + payment.amount
  const isFullPayment = covers(paidSoFar, invoice.total)

  // Only one request can move a payment out of PENDING.
  const receiptNumber = `${invoice.number}-R${invoice.payments.filter((p) => p.status === "CONFIRMED").length + 1}`
  const stageLabel = payment.stageLabel || schedule(invoice, confirmedTotal(invoice.payments)).next?.label || "Payment"
  const claimed = await prisma.payment.updateMany({
    where: { id: paymentId, status: "PENDING" },
    data: { status: "CONFIRMED", confirmedAt: new Date(), receiptNumber, stageLabel },
  })
  if (claimed.count === 0) throw new Error("Payment already confirmed")

  await prisma.invoice.update({
    where: { id: invoice.id },
    data: {
      depositPaid: true,
      depositPaidAt: new Date(),
      status: isFullPayment ? "PAID" : "PARTIAL",
      paidAt: isFullPayment ? new Date() : undefined,
    },
  })

  const req = await prisma.projectRequest.findFirst({
    where: { invoiceId: invoice.id },
  })

  if (req) {
    await prisma.projectRequest.update({
      where: { id: req.id },
      data: { depositPaid: true, ...(req.status === "DELIVERED" || isFullPayment ? {} : { status: "DEPOSIT_PAID" }) },
    })
  }

  // The first confirmed payment starts the delivery countdown
  try {
    await startCountdown(invoice.id)
  } catch (e) {
    console.error("[COUNTDOWN] Failed to start:", invoice.id, e)
  }

  // Send the receipt, with its PDF, to the client
  if (invoice.client?.email) {
    const brandName = invoice.user.brandName || invoice.user.name || "Freelancer"
    try {
      const receipt = await receiptPdf(paymentId)
      const { subject, html } = receiptEmail({
        clientName: invoice.client.name,
        invoiceNumber: invoice.number,
        receiptNumber,
        amountPaid: formatMoney(payment.amount, invoice.currency),
        balance: isFullPayment ? undefined : formatMoney(invoice.total - paidSoFar, invoice.currency),
        nextLabel: schedule(invoice, paidSoFar).next?.label,
        receiptLink: `${getBaseUrl()}/api/receipt/${paymentId}`,
        brandColor: invoice.user.brandColor || "#2F5BFF",
        brandName,
      })
      await sendEmail({
        to: invoice.client.email,
        subject,
        html,
        fromName: brandName,
        replyTo: invoice.user.email,
        attachments: receipt ? [{ filename: `Receipt ${receiptNumber}.pdf`, content: Buffer.from(receipt.bytes) }] : undefined,
      })
    } catch (e) {
      console.error("[RECEIPT EMAIL] Failed to send:", e)
    }
  }

  revalidatePath("/invoices")
  revalidatePath(`/invoices/${invoice.id}`)
  if (req) revalidatePath(`/requests/${req.id}`)
}

export async function deleteInvoice(id: string) {
  const session = await auth()
  if (!session?.user) throw new Error("Not authenticated")

  await prisma.invoice.deleteMany({
    where: { id, userId: session.user.id },
  })

  revalidatePath("/invoices")
  redirect("/invoices")
}
