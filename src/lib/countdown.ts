import { prisma } from "@/lib/db"
import { pushToUser } from "@/lib/push"

export const DEFAULT_DELIVERY_DAYS = 14
const DAY = 86_400_000

// The calendar day in Nigeria, as a number
export const dayOf = (date: Date) => Math.floor((date.getTime() + 3_600_000) / DAY)
export const daysLeft = (deadline: Date, now = new Date()) => dayOf(deadline) - dayOf(now)

export function leftLabel(left: number) {
  if (left > 1) return `${left} days left`
  if (left === 1) return "1 day left"
  if (left === 0) return "Due today"
  return left === -1 ? "1 day late" : `${-left} days late`
}

/** Starts the delivery countdown when the first payment on an invoice is confirmed. */
export async function startCountdown(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: { items: true, project: true } })
  if (!invoice) return
  const now = new Date()
  const deadline = new Date(now.getTime() + (invoice.deliveryDays ?? DEFAULT_DELIVERY_DAYS) * DAY)
  let name = invoice.project?.name ?? ""

  if (invoice.project) {
    // Already counting, or finished
    if (invoice.project.startDate || invoice.project.status === "COMPLETED") return
    await prisma.project.update({ where: { id: invoice.project.id }, data: { startDate: now, deadline: invoice.project.deadline ?? deadline, status: "ACTIVE" } })
  } else {
    const first = invoice.items[0]?.description || invoice.number
    name = invoice.items.length > 1 ? `${first} and more` : first
    const project = await prisma.project.create({
      data: { userId: invoice.userId, clientId: invoice.clientId, name, status: "ACTIVE", startDate: now, deadline, budget: invoice.total },
    })
    await prisma.invoice.update({ where: { id: invoice.id }, data: { projectId: project.id } })
  }

  await pushToUser(invoice.userId, { title: "Countdown started", body: `${name}: ${leftLabel(daysLeft(invoice.project?.deadline ?? deadline))}`, url: "/time" })
}
