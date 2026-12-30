import { Database, Mail, BellRing, CalendarClock, CheckCircle2, AlertTriangle, Trash2 } from "lucide-react"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { contains } from "@/lib/admin-data"
import { clearErrors } from "@/app/actions/admin"
import { Badge, Empty, Pager, PER_PAGE, Toolbar, pageOf, when } from "@/components/admin/parts"
import type { Prisma } from "@/generated/prisma/client"

export default async function AdminHealth(props: { searchParams: Promise<{ q?: string; filter?: string; page?: string }> }) {
  await requireAdmin()
  const query = await props.searchParams
  const q = query.q?.trim() ?? ""
  const page = pageOf(query.page)
  const where: Prisma.AppErrorWhereInput = {
    ...(query.filter === "email" ? { kind: { startsWith: "Email" } } : query.filter === "page" ? { NOT: { kind: { startsWith: "Email" } } } : {}),
    ...(q ? { OR: [{ kind: contains(q) }, { message: contains(q) }] } : {}),
  }
  const [count, errors, today] = await Promise.all([
    prisma.appError.count({ where }),
    prisma.appError.findMany({ where, orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE }),
    prisma.appError.count({ where: { createdAt: { gt: new Date(Date.now() - 86_400_000) } } }),
  ])
  const checks = [
    { name: "Database", icon: Database, ok: true, about: "Saves everything in Kredo" },
    { name: "Email", icon: Mail, ok: !!(process.env.SMTP_USER && process.env.SMTP_PASS) || !!process.env.RESEND_API_KEY, about: "Invoices, receipts and reset links" },
    { name: "Phone notifications", icon: BellRing, ok: !!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY), about: "Alerts on users' phones" },
    { name: "Daily reminders", icon: CalendarClock, ok: !!process.env.CRON_SECRET, about: "Deadlines and money owed" },
  ]
  const allGood = checks.every((c) => c.ok) && !today
  return (
    <>
      <section className={allGood ? "ad-card ad-banner" : "ad-card ad-banner ad-warn"}>
        {allGood ? <CheckCircle2 className="h-9 w-9" /> : <AlertTriangle className="h-9 w-9" />}
        <div>
          <h2>{allGood ? "All good" : "Something needs a look"}</h2>
          <p>{today ? `${today} ${today === 1 ? "error" : "errors"} in the last 24 hours` : "No errors in the last 24 hours"}</p>
        </div>
      </section>
      <div className="ad-stats">
        {checks.map(({ name, icon: Icon, ok, about }) => (
          <div key={name} className="ad-stat">
            <span className="ad-stat-label">{name}<Icon className="h-4 w-4" /></span>
            <Badge tone={ok ? "confirmed" : "rejected"}>{ok ? "set up" : "not set up"}</Badge>
            <span className="ad-stat-label">{about}</span>
          </div>
        ))}
      </div>
      <Toolbar base="/admin/health" query={query} count={count} placeholder="Search errors" filters={[["", "All"], ["email", "Email"], ["page", "Pages"]]} />
      <section className="ad-card">
        <header>
          <h2>Errors</h2>
          {!!count && <form action={clearErrors}><button type="submit" className="ad-pill"><Trash2 className="h-3.5 w-3.5" />Clear all errors</button></form>}
        </header>
        {!errors.length && <Empty icon={CheckCircle2} title="No errors recorded" text="Failed emails and crashed pages show here." />}
        <ul className="ad-rows ad-top">
          {errors.map((e) => (
            <li key={e.id}>
              <span className="ad-icon" data-tone="admin-failed"><AlertTriangle className="h-4 w-4" /></span>
              <div>
                <strong>{e.kind}</strong>
                <details><summary>Details</summary><p className="ad-text">{e.message}</p></details>
              </div>
              <time>{when(e.createdAt)}</time>
            </li>
          ))}
        </ul>
        <Pager base="/admin/health" query={query} page={page} count={count} />
      </section>
    </>
  )
}
