import { prisma } from "@/lib/db"

const WEEK = 7 * 86_400_000

/** Ask after a first sent invoice, a confirmed payment or a week of use. Closed without answering: ask again in 7 days. */
export async function shouldAskRating(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { createdAt: true, ratingAskedAt: true, rating: { select: { userId: true } } } })
  if (!user || user.rating) return false
  if (user.ratingAskedAt && Date.now() - user.ratingAskedAt.getTime() < WEEK) return false
  if (Date.now() - user.createdAt.getTime() >= WEEK) return true
  const [sent, paid] = await Promise.all([
    prisma.invoice.count({ where: { userId, status: { notIn: ["DRAFT", "CANCELLED"] } } }),
    prisma.payment.count({ where: { status: "CONFIRMED", invoice: { userId } } }),
  ])
  return sent + paid > 0
}
