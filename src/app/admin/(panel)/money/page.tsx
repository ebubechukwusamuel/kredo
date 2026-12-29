import { requireAdmin } from "@/lib/admin"
import Link from "next/link"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { moneyTotals } from "@/lib/admin-data"
import { Amounts, Stat, Title, when } from "@/components/admin/parts"

export default async function AdminMoney() {
  await requireAdmin()
  const [money, payments] = await Promise.all([
    moneyTotals(),
    prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { proof: { select: { paymentId: true } }, invoice: { select: { number: true, currency: true, userId: true, user: { select: { name: true, email: true } }, client: { select: { name: true } } } } },
    }),
  ])
  return (
    <>
      <Title title="Money" sub="Clients pay your users directly. These are records, not money held by Kredo." />
      <div className="ad-stats">
        <Stat label="Total invoiced" value={<Amounts rows={money.invoiced} />} />
        <Stat label="Confirmed paid" value={<Amounts rows={money.paid} />} />
      </div>
      <section className="ad-card">
        <h2>Latest payments</h2>
        {!payments.length && <p className="ad-empty">No payments yet.</p>}
        <ul className="ad-list">
          {payments.map((p) => (
            <li key={p.id}>
              <div>
                <strong>{formatMoney(p.amount, p.invoice.currency)} · {p.invoice.number}</strong>
                <span><Link href={`/admin/users/${p.invoice.userId}`}>{p.invoice.user.name || p.invoice.user.email}</Link> from {p.invoice.client.name}</span>
                <span>{when(p.createdAt)}{p.proof && <> · <a href={`/api/proof/${p.id}`} target="_blank">proof</a></>}</span>
              </div>
              <em data-type={p.status}>{p.status.toLowerCase()}</em>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
