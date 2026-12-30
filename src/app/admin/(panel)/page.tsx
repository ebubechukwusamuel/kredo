import Link from "next/link"
import { Users, UserPlus, Activity, Receipt, FileText, Clock, Star, AlertTriangle } from "lucide-react"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { notAdmin } from "@/lib/admin-email"
import { moneyTotals, recentActivity } from "@/lib/admin-data"
import { Amounts, Avatar, Empty, Feed, Stat, when } from "@/components/admin/parts"
import { Live } from "@/components/admin/live"

const DAY = 86_400_000

export default async function AdminHome() {
  await requireAdmin()
  const since = (days: number) => new Date(Date.now() - days * DAY)
  const [users, fresh, active, invoices, proposals, waiting, errors, money, joined, activity, newest, rating] = await Promise.all([
    prisma.user.count({ where: notAdmin() }),
    prisma.user.count({ where: { ...notAdmin(), createdAt: { gt: since(7) } } }),
    prisma.user.count({ where: { ...notAdmin(), lastSeenAt: { gt: since(7) } } }),
    prisma.invoice.count(),
    prisma.proposal.count(),
    prisma.payment.count({ where: { status: "PENDING" } }),
    prisma.appError.count({ where: { createdAt: { gt: since(1) } } }),
    moneyTotals(),
    prisma.user.findMany({ where: { ...notAdmin(), createdAt: { gt: since(14) } }, select: { createdAt: true } }),
    recentActivity(8),
    prisma.user.findMany({ where: notAdmin(), orderBy: { createdAt: "desc" }, take: 5, select: { id: true, name: true, email: true, createdAt: true } }),
    prisma.rating.aggregate({ _avg: { stars: true }, _count: true }),
  ])

  const day = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short" })
  const days = Array.from({ length: 14 }, (_, i) => day(since(13 - i)))
  const counts = days.map((label) => joined.filter((u) => day(u.createdAt) === label).length)
  const top = Math.max(1, ...counts)

  return (
    <>
      <div className="ad-grid">
        <section className="ad-card ad-blue">
          <p>Total invoiced on Kredo</p>
          <strong className="ad-big"><Amounts rows={money.invoiced} /></strong>
          <p>Confirmed paid</p>
          <strong className="ad-mid"><Amounts rows={money.paid} /></strong>
          <Link href="/admin/money" className="ad-pill">See all payments</Link>
        </section>
        <section className="ad-card ad-span2">
          <header><h2>Sign-ups, last 14 days</h2><Live /></header>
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
      </div>

      <div className="ad-stats">
        <Stat label="Users" value={users} href="/admin/users" icon={Users} />
        <Stat label="New in 7 days" value={fresh} href="/admin/users?filter=new" icon={UserPlus} />
        <Stat label="Active in 7 days" value={active} href="/admin/users?filter=active" icon={Activity} />
        <Stat label="Invoices" value={invoices} href="/admin/activity?filter=invoice" icon={Receipt} />
        <Stat label="Proposals" value={proposals} href="/admin/activity?filter=proposal" icon={FileText} />
        <Stat label="Payments waiting" value={waiting} href="/admin/money?filter=PENDING" icon={Clock} tone={waiting ? "amber" : undefined} />
        <Stat label="Average rating" value={rating._avg.stars ? `${rating._avg.stars.toFixed(1)} / 5` : "None yet"} href="/admin/feedback" icon={Star} />
        <Stat label="Errors in 24 hours" value={errors} href="/admin/health" icon={AlertTriangle} tone={errors ? "red" : undefined} />
      </div>

      <div className="ad-grid">
        <section className="ad-card ad-span2">
          <header><h2>Latest activity</h2><Link href="/admin/activity" className="ad-pill">View all</Link></header>
          <Feed rows={activity} />
        </section>
        <section className="ad-card">
          <header><h2>Newest users</h2><Link href="/admin/users" className="ad-pill">View all</Link></header>
          {!newest.length && <Empty icon={Users} title="No users yet" />}
          <ul className="ad-rows">
            {newest.map((u) => (
              <li key={u.id}>
                <Avatar name={u.name || u.email} />
                <div><strong><Link href={`/admin/users/${u.id}`}>{u.name || u.email}</Link></strong><span>{when(u.createdAt)}</span></div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
