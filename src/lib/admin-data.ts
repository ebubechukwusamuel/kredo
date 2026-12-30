import { prisma } from "@/lib/db"
import type { Prisma } from "@/generated/prisma/client"

/** The admin's own sign-ins are not user activity. What the admin does to accounts still shows. */
export async function userActivity(where: Prisma.ActivityWhereInput = {}): Promise<Prisma.ActivityWhereInput> {
  const admin = await adminId()
  return admin ? { AND: [where, { NOT: { userId: admin, type: { in: ["signup", "login"] } } }] } : where
}

async function adminId() {
  const email = process.env.ADMIN_EMAIL?.trim()
  if (!email) return null
  const row = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } })
  return row?.id ?? null
}

export async function recentActivity(take: number, where: Prisma.ActivityWhereInput = {}, skip = 0) {
  const admin = await adminId()
  const rows = await prisma.activity.findMany({ where: await userActivity(where), orderBy: { createdAt: "desc" }, take, skip })
  const users = await prisma.user.findMany({
    where: { id: { in: rows.flatMap((r) => (r.userId ? [r.userId] : [])) } },
    select: { id: true, name: true, email: true },
  })
  const names = new Map(users.map((u) => [u.id, u.name || u.email]))
  return rows.map((r) =>
    r.userId && r.userId === admin ? { ...r, userId: null, who: "Admin" } : { ...r, who: r.userId ? names.get(r.userId) : undefined },
  )
}

/** Amounts are never added across currencies. */
export async function moneyTotals(userId?: string) {
  const [invoiced, payments] = await Promise.all([
    prisma.invoice.groupBy({ by: ["currency"], where: { userId, status: { notIn: ["DRAFT", "CANCELLED"] } }, _sum: { total: true } }),
    prisma.payment.findMany({ where: { status: "CONFIRMED", invoice: { userId } }, select: { amount: true, invoice: { select: { currency: true } } } }),
  ])
  const paid = new Map<string, number>()
  for (const p of payments) paid.set(p.invoice.currency, (paid.get(p.invoice.currency) ?? 0) + p.amount)
  return {
    invoiced: invoiced.map((r) => ({ currency: r.currency, amount: r._sum.total ?? 0 })),
    paid: [...paid].map(([currency, amount]) => ({ currency, amount })),
  }
}

export const contains = (q: string) => ({ contains: q, mode: "insensitive" as const })
