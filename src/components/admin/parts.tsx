import Link from "next/link"
import { formatMoney } from "@/lib/money"

// Times are shown in Nigerian time
export const when = (d?: Date | null) =>
  d ? d.toLocaleString("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Never"

export function Title({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="ad-title">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      {children}
    </header>
  )
}

export function Stat({ label, value, href }: { label: string; value: React.ReactNode; href?: string }) {
  const inside = <><span>{label}</span><strong>{value}</strong></>
  return href ? <Link href={href} className="ad-stat">{inside}</Link> : <div className="ad-stat">{inside}</div>
}

export function Amounts({ rows }: { rows: { currency: string; amount: number }[] }) {
  return rows.length ? <>{rows.map((r) => <span key={r.currency} className="block">{formatMoney(r.amount, r.currency)}</span>)}</> : <>0</>
}

export type Row = { id: string; type: string; detail: string; createdAt: Date; userId: string | null; who?: string }

export function Feed({ rows }: { rows: Row[] }) {
  if (!rows.length) return <p className="ad-empty">Nothing has happened yet.</p>
  return (
    <ul className="ad-list">
      {rows.map((r) => (
        <li key={r.id}>
          <div>
            <strong>{r.detail}</strong>
            <span>{r.userId && r.who ? <Link href={`/admin/users/${r.userId}`}>{r.who}</Link> : "Deleted account"} · {when(r.createdAt)}</span>
          </div>
          <em data-type={r.type}>{r.type}</em>
        </li>
      ))}
    </ul>
  )
}
