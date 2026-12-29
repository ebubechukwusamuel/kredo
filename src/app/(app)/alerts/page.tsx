import Link from "next/link"
import { redirect } from "next/navigation"
import { Bell, Inbox, Wallet } from "lucide-react"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"

export default async function AlertsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const [payments, requests] = await Promise.all([
    prisma.payment.findMany({
      where: { status: "PENDING", invoice: { userId: session.user.id } },
      include: { invoice: { include: { client: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.projectRequest.findMany({ where: { userId: session.user.id, status: "PENDING" }, orderBy: { createdAt: "desc" } }),
  ])

  const rows = [
    ...payments.map((p) => ({ id: p.id, href: `/invoices/${p.invoiceId}`, Icon: Wallet, title: `${p.invoice.client.name} says they paid ${formatMoney(p.amount, p.invoice.currency)}`, detail: `Check ${p.invoice.number}`, at: p.createdAt })),
    ...requests.map((r) => ({ id: r.id, href: `/requests/${r.id}`, Icon: Inbox, title: `New request from ${r.clientName}`, detail: r.projectName, at: r.createdAt })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime())

  return (
    <div className="page-shell page-stack max-w-3xl">
      <h1 className="page-title">Alerts</h1>
      {rows.length === 0 ? (
        <div className="app-panel rounded-2xl p-8 text-center">
          <Bell className="mx-auto h-6 w-6 text-white/40" />
          <p className="mt-3 text-sm text-white/55">Nothing is waiting for you. New payments and requests show here.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {rows.map(({ id, href, Icon, title, detail }) => (
            <li key={id}>
              <Link href={href} className="app-panel flex items-center gap-3 rounded-2xl p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2F5BFF]/20 text-blue-300"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 text-sm font-semibold text-white">{title}<span className="block truncate text-xs font-normal text-white/45">{detail}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
