import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { confirmedTotal } from "@/lib/payments"
import { schedule } from "@/lib/plan"
import { sendEmail, clientNoticeEmail, getBaseUrl } from "@/lib/email"
import { daysLeft, leftLabel } from "@/lib/countdown"
import { pushToUser } from "@/lib/push"

export const maxDuration = 60

// Days left until the due date on which a reminder goes out. Negative means overdue.
const REMIND_ON = [3, 0, -3, -7, -14, -21, -28]
const DAY = 86_400_000
// Days left on a project on which its owner is reminded
const PROJECT_ON = [14, 7, 5, 3, 2, 1, 0, -1, -3, -7, -14]

// The calendar day in Nigeria, as a number
const dayOf = (date: Date) => Math.floor((date.getTime() + 3_600_000) / DAY)

/** Vercel calls this once a day. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Not allowed", { status: 401 })

  const invoices = await prisma.invoice.findMany({
    where: { status: { in: ["SENT", "VIEWED", "PARTIAL", "OVERDUE"] }, user: { remindersOn: true, suspendedAt: null } },
    include: { user: true, client: { select: { name: true, email: true } }, payments: true },
  })

  const today = dayOf(new Date())
  let sent = 0
  for (const invoice of invoices) {
    // While a reported payment is being checked, the client is not chased
    if (!invoice.client.email || invoice.payments.some((p) => p.status === "PENDING")) continue
    const { next, due } = schedule(invoice, confirmedTotal(invoice.payments))
    const dueDate = next?.due ? new Date(next.due) : invoice.dueDate
    if (!next || !dueDate || due <= 0.01) continue
    const left = dayOf(dueDate) - today
    if (!REMIND_ON.includes(left)) continue

    // Claim today's reminder first, so running twice never sends twice
    const claimed = await prisma.invoice.updateMany({
      where: { id: invoice.id, OR: [{ lastReminderAt: null }, { lastReminderAt: { lt: new Date(today * DAY - 3_600_000) } }] },
      data: { lastReminderAt: new Date() },
    })
    if (!claimed.count) continue

    const brandName = invoice.user.brandName || invoice.user.name || "Freelancer"
    const amount = formatMoney(due, invoice.currency)
    const when = dueDate.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    const state = left > 0 ? `is due on ${when}` : left === 0 ? "is due today" : `was due on ${when}`
    try {
      const { subject, html } = clientNoticeEmail({
        subject: `Reminder: ${amount} ${state} (${invoice.number})`,
        heading: left < 0 ? "Payment overdue" : "Payment reminder",
        clientName: invoice.client.name,
        lines: [`${next.label} of ${amount} on invoice ${invoice.number} from ${brandName} ${state}.`, "If you have already paid, open the invoice and send your proof of payment."],
        button: "View invoice",
        link: `${getBaseUrl()}/${invoice.user.slug || "freelancer"}/invoice/${invoice.id}`,
        brandColor: invoice.user.brandColor || "#2F5BFF",
        brandName,
      })
      await sendEmail({ to: invoice.client.email, subject, html, fromName: brandName, replyTo: invoice.user.email })
      sent++
    } catch (e) {
      console.error("[REMINDER] Failed:", invoice.id, e)
    }
  }

  let nudged = 0
  const projects = await prisma.project.findMany({
    where: { status: "ACTIVE", deadline: { not: null }, user: { suspendedAt: null } },
    include: { user: true, client: { select: { name: true } } },
  })
  for (const project of projects) {
    const left = daysLeft(project.deadline!)
    if (!PROJECT_ON.includes(left)) continue
    const claimed = await prisma.project.updateMany({
      where: { id: project.id, OR: [{ lastReminderAt: null }, { lastReminderAt: { lt: new Date(today * DAY - 3_600_000) } }] },
      data: { lastReminderAt: new Date() },
    })
    if (!claimed.count) continue
    try {
      await pushToUser(project.userId, { title: project.name, body: `${leftLabel(left)} for ${project.client.name}`, url: "/time" })
      const { subject, html } = clientNoticeEmail({
        subject: `${leftLabel(left)}: ${project.name}`,
        heading: leftLabel(left),
        clientName: project.user.name || "there",
        lines: [`${project.name} for ${project.client.name}.`, "Open your countdown to change the date or mark it as delivered."],
        button: "Open countdown",
        link: `${getBaseUrl()}/time`,
        brandColor: project.user.brandColor || "#2F5BFF",
        brandName: "Kredo",
      })
      await sendEmail({ to: project.user.email, subject, html, fromName: "Kredo" })
      nudged++
    } catch (e) {
      console.error("[PROJECT REMINDER] Failed:", project.id, e)
    }
  }

  return Response.json({ checked: invoices.length, sent, nudged })
}
