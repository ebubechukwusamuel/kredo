import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { moneyTotals, recentActivity } from "@/lib/admin-data"
import { Amounts, Feed, Stat, Title } from "@/components/admin/parts"
import { Live } from "@/components/admin/live"

const DAY = 86_400_000

export default async function AdminHome() {
  await requireAdmin()
  const since = (days: number) => new Date(Date.now() - days * DAY)
  const [users, fresh, active, invoices, proposals, waiting, errors, money, joined, activity] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gt: since(7) } } }),
    prisma.user.count({ where: { lastSeenAt: { gt: since(7) } } }),
    prisma.invoice.count(),
    prisma.proposal.count(),
    prisma.payment.count({ where: { status: "PENDING" } }),
    prisma.appError.count({ where: { createdAt: { gt: since(1) } } }),
    moneyTotals(),
    prisma.user.findMany({ where: { createdAt: { gt: since(14) } }, select: { createdAt: true } }),
    recentActivity(12),
  ])

  const day = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short" })
  const days = Array.from({ length: 14 }, (_, i) => day(since(13 - i)))
  const counts = days.map((label) => joined.filter((u) => day(u.createdAt) === label).length)
  const top = Math.max(1, ...counts)

  return (
    <>
      <Title title="Overview" sub="Everything happening in Kredo."><Live /></Title>
      <div className="ad-stats">
        <Stat label="Users" value={users} href="/admin/users" />
        <Stat label="New in 7 days" value={fresh} href="/admin/users" />
        <Stat label="Active in 7 days" value={active} href="/admin/users" />
        <Stat label="Invoices" value={invoices} />
        <Stat label="Proposals" value={proposals} />
        <Stat label="Payments waiting" value={waiting} href="/admin/money" />
        <Stat label="Total invoiced" value={<Amounts rows={money.invoiced} />} href="/admin/money" />
        <Stat label="Confirmed paid" value={<Amounts rows={money.paid} />} href="/admin/money" />
        <Stat label="Errors in 24 hours" value={errors} href="/admin/health" />
      </div>
      <section className="ad-card">
        <h2>Sign-ups, last 14 days</h2>
        <div className="ad-bars">
          {days.map((label, i) => (
            <div key={label} title={`${label}: ${counts[i]}`}>
              <b>{counts[i] || ""}</b>
              <i style={{ height: `${(counts[i] / top) * 100}%` }} />
              <small>{label.split(" ")[0]}</small>
            </div>
          ))}
        </div>
      </section>
      <section className="ad-card"><h2>Latest activity</h2><Feed rows={activity} /></section>
    </>
  )
}
