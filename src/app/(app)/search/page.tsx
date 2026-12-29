import { redirect } from "next/navigation"
import Link from "next/link"
import { Search } from "lucide-react"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"

export default async function SearchPage(props: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await props.searchParams).q ?? "").trim().slice(0, 80)
  const userId = (await auth())?.user?.id
  if (!userId) redirect("/login")
  const has = { contains: q, mode: "insensitive" as const }

  const [clients, invoices, proposals, projects] = q
    ? await Promise.all([
        prisma.client.findMany({ where: { userId, OR: [{ name: has }, { email: has }, { company: has }] }, take: 10 }),
        prisma.invoice.findMany({ where: { userId, OR: [{ number: has }, { client: { name: has } }] }, include: { client: true }, take: 10, orderBy: { createdAt: "desc" } }),
        prisma.proposal.findMany({ where: { userId, OR: [{ title: has }, { client: { name: has } }] }, include: { client: true }, take: 10, orderBy: { createdAt: "desc" } }),
        prisma.project.findMany({ where: { userId, OR: [{ name: has }, { client: { name: has } }] }, include: { client: true }, take: 10 }),
      ])
    : [[], [], [], []]

  const groups = [
    { title: "Clients", rows: clients.map((c) => ({ href: `/clients/${c.id}`, title: c.name, sub: c.email ?? c.company ?? "" })) },
    { title: "Invoices", rows: invoices.map((i) => ({ href: `/invoices/${i.id}`, title: `${i.number}, ${i.client.name}`, sub: formatMoney(i.total, i.currency) })) },
    { title: "Proposals", rows: proposals.map((p) => ({ href: `/proposals/${p.id}`, title: p.title, sub: p.client.name })) },
    { title: "Projects", rows: projects.map((p) => ({ href: `/projects/${p.id}`, title: p.name, sub: p.client.name })) },
  ].filter((g) => g.rows.length)

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold text-white">Search</h1>
      <form action="/search" role="search" className="flex gap-2">
        <input name="q" type="search" defaultValue={q} autoFocus aria-label="Search" placeholder="Client, invoice number, project" className="min-w-0 flex-1 rounded-full border px-5" />
        <button type="submit" aria-label="Search" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2F5BFF] text-white">
          <Search className="h-4 w-4" />
        </button>
      </form>
      {q && groups.length === 0 && <p className="text-sm text-white/60">Nothing matches &quot;{q}&quot;. Try a client name or invoice number.</p>}
      {groups.map((g) => (
        <section key={g.title} className="tile p-3">
          <h2 className="px-3 py-2 text-sm font-bold text-white">{g.title}</h2>
          {g.rows.map((r) => (
            <Link key={r.href} href={r.href} className="flex items-center justify-between gap-3 rounded-2xl px-3 py-3 hover:bg-white/[0.06]">
              <span className="truncate text-sm font-semibold text-white">{r.title}</span>
              <span className="shrink-0 text-xs text-white/50">{r.sub}</span>
            </Link>
          ))}
        </section>
      ))}
    </div>
  )
}
