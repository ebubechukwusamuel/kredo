"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { cleanPlan } from "@/lib/plan"
import { pushToUser } from "@/lib/push"
import { sendEmail, clientNoticeEmail, getBaseUrl } from "@/lib/email"

async function userId() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Not authenticated")
  return session.user.id
}

/** Stages can change until the first payment is reported. */
export async function savePlan(invoiceId: string, input: unknown) {
  const owner = await userId()
  const plan = cleanPlan(input)
  if (!plan) return { ok: false, error: "Give each stage a name, and make them add up to 100%." }
  const changed = await prisma.invoice.updateMany({
    where: { id: invoiceId, userId: owner, payments: { none: { status: { in: ["PENDING", "CONFIRMED"] } } } },
    data: { plan },
  })
  if (!changed.count) return { ok: false, error: "A payment has started, so the stages are locked." }
  revalidatePath(`/invoices/${invoiceId}`)
  return { ok: true, error: "" }
}

export async function rejectPayment(paymentId: string, note: string) {
  const owner = await userId()
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, status: "PENDING", invoice: { userId: owner } },
    include: { invoice: { include: { client: true, user: true } } },
  })
  if (!payment) throw new Error("Payment not found")
  const rejectNote = note.trim().slice(0, 500) || "We have not received this payment yet. Please check and send your proof again."

  const claimed = await prisma.payment.updateMany({
    where: { id: paymentId, status: "PENDING" },
    data: { status: "REJECTED", rejectedAt: new Date(), rejectNote },
  })
  if (!claimed.count) throw new Error("Payment already handled")

  const { invoice } = payment
  if (invoice.client.email) {
    const brandName = invoice.user.brandName || invoice.user.name || "Freelancer"
    try {
      const { subject, html } = clientNoticeEmail({
        subject: `We could not find your payment (${invoice.number})`,
        heading: "Payment not found yet",
        clientName: invoice.client.name,
        lines: [`${brandName} checked for your payment of ${formatMoney(payment.amount, invoice.currency)} on invoice ${invoice.number} and has not found it.`, rejectNote],
        button: "Open invoice",
        link: `${getBaseUrl()}/${invoice.user.slug || "freelancer"}/invoice/${invoice.id}`,
        brandColor: invoice.color || invoice.user.brandColor || "#2F5BFF",
        brandName,
      })
      await sendEmail({ to: invoice.client.email, subject, html, fromName: brandName, replyTo: invoice.user.email })
    } catch (e) {
      console.error("[NOT FOUND EMAIL] Failed:", e)
    }
  }

  revalidatePath("/invoices")
  revalidatePath(`/invoices/${invoice.id}`)
}

export async function setReminders(on: boolean) {
  await prisma.user.update({ where: { id: await userId() }, data: { remindersOn: on === true } })
  revalidatePath("/settings")
}

export async function saveDevice(sub: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }) {
  const owner = await userId()
  const { endpoint, keys } = sub
  // Only the real push services, so nobody can point our server at another address
  if (!endpoint || !keys?.p256dh || !keys.auth || !/^https:\/\/[^/]*(\.googleapis\.com|\.push\.apple\.com|\.mozilla\.com|\.notify\.windows\.com)\//.test(endpoint)) {
    return { ok: false }
  }
  const data = { userId: owner, p256dh: keys.p256dh, auth: keys.auth }
  await prisma.pushSubscription.upsert({ where: { endpoint }, create: { endpoint, ...data }, update: data })
  await pushToUser(owner, { title: "Notifications are on", body: "Kredo will tell you when a client reports a payment.", url: "/alerts" })
  return { ok: true }
}

export async function removeDevice(endpoint: string) {
  await prisma.pushSubscription.deleteMany({ where: { endpoint, userId: await userId() } })
}
