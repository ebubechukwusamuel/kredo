import Link from "next/link"
import { Users, ChevronRight } from "lucide-react"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { notAdmin } from "@/lib/admin-email"
import { contains } from "@/lib/admin-data"
import { Avatar, Badge, Empty, Pager, PER_PAGE, Toolbar, pageOf, when } from "@/components/admin/parts"
import type { Prisma } from "@/generated/prisma/client"

export default async function AdminUsers(props: { searchParams: Promise<{ q?: string; filter?: string; page?: string }> }) {
  await requireAdmin()
  const query = await props.searchParams
  const q = query.q?.trim() ?? ""
  const page = pageOf(query.page)
  const week = new Date(Date.now() - 7 * 86_400_000)
  const filters: Record<string, Prisma.UserWhereInput> = { new: { createdAt: { gt: week } }, active: { lastSeenAt: { gt: week } }, suspended: { suspendedAt: { not: null } } }
  const where: Prisma.UserWhereInput = {
    ...notAdmin(),
    ...filters[query.filter ?? ""],
    ...(q ? { OR: [{ name: contains(q) }, { email: contains(q) }, { brandName: contains(q) }] } : {}),
  }
  const [count, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where, orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE,
      select: { id: true, name: true, email: true, brandName: true, createdAt: true, lastSeenAt: true, suspendedAt: true, _count: { select: { clients: true, invoices: true, proposals: true } } },
    }),
  ])
  return (
    <>
      <Toolbar base="/admin/users" query={query} count={count} placeholder="Search name, email or business" filters={[["", "All"], ["new", "New this week"], ["active", "Active this week"], ["suspended", "Suspended"]]} />
      <section className="ad-card">
        {!users.length && <Empty icon={Users} title="No user matches" text="Try another word or filter." />}
        <ul className="ad-rows ad-links">
          {users.map((u) => (
            <li key={u.id}>
              <Link href={`/admin/users/${u.id}`}>
                <Avatar name={u.name || u.email} />
                <div>
                  <strong>{u.name || u.email} {u.suspendedAt && <Badge tone="rejected">suspended</Badge>}</strong>
                  <span>{u.email}{u.brandName ? ` · ${u.brandName}` : ""}</span>
                </div>
                <div className="ad-nums">
                  <p><b>{u._count.clients}</b>clients</p>
                  <p><b>{u._count.invoices}</b>invoices</p>
                  <p><b>{u._count.proposals}</b>proposals</p>
                </div>
                <time>Last seen<br />{when(u.lastSeenAt)}</time>
                <ChevronRight className="h-4 w-4 shrink-0 opacity-40" />
              </Link>
            </li>
          ))}
        </ul>
        <Pager base="/admin/users" query={query} page={page} count={count} />
      </section>
    </>
  )
}
