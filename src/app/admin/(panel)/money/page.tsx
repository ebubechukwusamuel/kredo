import Link from "next/link"
import { Wallet, CheckCircle2, Clock, Receipt, Paperclip } from "lucide-react"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { contains, moneyTotals } from "@/lib/admin-data"
import { Amounts, Badge, Empty, Pager, PER_PAGE, Stat, Toolbar, pageOf, when } from "@/components/admin/parts"
import type { Prisma } from "@/generated/prisma/client"

const LABEL = { PENDING: "waiting", CONFIRMED: "confirmed", REJECTED: "not found" } as const

export default async function AdminMoney(props: { searchParams: Promise<{ q?: string; filter?: string; page?: string }> }) {
  await requireAdmin()
  const query = await props.searchParams
  const q = query.q?.trim() ?? ""
  const page = pageOf(query.page)
  const status = query.filter === "PENDING" || query.filter === "CONFIRMED" || query.filter === "REJECTED" ? query.filter : undefined
  const where: Prisma.PaymentWhereInput = {
    status,
    ...(q ? { invoice: { OR: [{ number: contains(q) }, { client: { name: contains(q) } }, { user: { OR: [{ name: contains(q) }, { email: contains(q) }] } }] } } : {}),
  }
  const [money, waiting, invoices, count, payments] = await Promise.all([
    moneyTotals(),
    prisma.payment.count({ where: { status: "PENDING" } }),
    prisma.invoice.count(),
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where, orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE,
      include: { proof: { select: { paymentId: true } }, invoice: { select: { number: true, currency: true, userId: true, user: { select: { name: true, email: true } }, client: { select: { name: true } } } } },
    }),
  ])
  return (
    <>
      <div className="ad-stats">
        <Stat label="Total invoiced" value={<Amounts rows={money.invoiced} />} icon={Wallet} tone="blue" />
        <Stat label="Confirmed paid" value={<Amounts rows={money.paid} />} icon={CheckCircle2} />
        <Stat label="Payments waiting" value={waiting} icon={Clock} tone={waiting ? "amber" : undefined} />
        <Stat label="Invoices" value={invoices} icon={Receipt} />
      </div>
      <p className="ad-note">Clients pay your users directly. These are records, not money held by Kredo.</p>
      <Toolbar base="/admin/money" query={query} count={count} placeholder="Search invoice number, user or client" filters={[["", "All"], ["PENDING", "Waiting"], ["CONFIRMED", "Confirmed"], ["REJECTED", "Not found"]]} />
      <section className="ad-card">
        {!payments.length && <Empty icon={Wallet} title="No payments here" text="A payment shows once a client reports one." />}
        <ul className="ad-rows">
          {payments.map((p) => (
            <li key={p.id}>
              <span className="ad-icon" data-tone="payment"><Wallet className="h-4 w-4" /></span>
              <div>
                <strong>{p.invoice.number} · {p.invoice.client.name}</strong>
                <span><Link href={`/admin/users/${p.invoice.userId}`}>{p.invoice.user.name || p.invoice.user.email}</Link> · {when(p.createdAt)}</span>
              </div>
              {p.proof && <a href={`/api/proof/${p.id}`} target="_blank" className="ad-pill"><Paperclip className="h-3.5 w-3.5" />Proof</a>}
              <div className="ad-amount"><b>{formatMoney(p.amount, p.invoice.currency)}</b><Badge tone={p.status}>{LABEL[p.status]}</Badge></div>
            </li>
          ))}
        </ul>
        <Pager base="/admin/money" query={query} page={page} count={count} />
      </section>
    </>
  )
}
