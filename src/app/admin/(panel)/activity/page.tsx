import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { contains, recentActivity, userActivity } from "@/lib/admin-data"
import { Feed, Pager, PER_PAGE, Toolbar, pageOf } from "@/components/admin/parts"
import { Live } from "@/components/admin/live"

const TYPES: [string, string][] = [["", "All"], ["signup", "Sign-ups"], ["login", "Sign-ins"], ["client", "Clients"], ["invoice", "Invoices"], ["payment", "Payments"], ["proposal", "Proposals"], ["request", "Requests"], ["project", "Projects"], ["feedback", "Feedback"], ["admin", "Admin"]]

export default async function AdminActivity(props: { searchParams: Promise<{ q?: string; filter?: string; page?: string }> }) {
  await requireAdmin()
  const query = await props.searchParams
  const q = query.q?.trim() ?? ""
  const page = pageOf(query.page)
  const people = q ? await prisma.user.findMany({ where: { OR: [{ name: contains(q) }, { email: contains(q) }] }, select: { id: true } }) : []
  const where = {
    ...(query.filter === "admin" ? { type: { startsWith: "admin" } } : query.filter ? { type: query.filter } : {}),
    ...(q ? { OR: [{ detail: contains(q) }, { userId: { in: people.map((p) => p.id) } }] } : {}),
  }
  const [count, rows] = await Promise.all([prisma.activity.count({ where: await userActivity(where) }), recentActivity(PER_PAGE, where, (page - 1) * PER_PAGE)])
  return (
    <>
      <Toolbar base="/admin/activity" query={query} count={count} placeholder="Search an action, person or invoice number" filters={TYPES} />
      <section className="ad-card">
        <header><h2>Timeline</h2><Live /></header>
        <Feed rows={rows} />
        <Pager base="/admin/activity" query={query} page={page} count={count} />
      </section>
    </>
  )
}
