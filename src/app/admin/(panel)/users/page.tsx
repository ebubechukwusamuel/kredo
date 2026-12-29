import { requireAdmin } from "@/lib/admin"
import Link from "next/link"
import { prisma } from "@/lib/db"
import { Title, when } from "@/components/admin/parts"

export default async function AdminUsers(props: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin()
  const q = (await props.searchParams).q?.trim() ?? ""
  const has = { contains: q, mode: "insensitive" as const }
  const users = await prisma.user.findMany({
    where: q ? { OR: [{ name: has }, { email: has }, { brandName: has }] } : {},
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { id: true, name: true, email: true, createdAt: true, lastSeenAt: true, suspendedAt: true, _count: { select: { clients: true, invoices: true, proposals: true } } },
  })
  return (
    <>
      <Title title="Users" sub={`${users.length} shown. Open one to see everything about them.`} />
      <form className="ad-search"><input name="q" defaultValue={q} type="search" aria-label="Search users" placeholder="Search name, email or business" /><button type="submit">Search</button></form>
      <section className="ad-card">
        {!users.length && <p className="ad-empty">No user matches that.</p>}
        <ul className="ad-list">
          {users.map((u) => (
            <li key={u.id}>
              <Link href={`/admin/users/${u.id}`}>
                <strong>{u.name || u.email}</strong>
                <span>{u.email}</span>
                <span>Joined {when(u.createdAt)} · Last seen {when(u.lastSeenAt)}</span>
                <span>{u._count.clients} clients · {u._count.invoices} invoices · {u._count.proposals} proposals</span>
              </Link>
              {u.suspendedAt && <em data-type="error">suspended</em>}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
