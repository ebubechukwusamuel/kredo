import Link from "next/link"
import { Search, UserPlus, LogIn, Users, Receipt, Wallet, FileText, Inbox, Briefcase, MessageSquare, ShieldCheck, ShieldAlert, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react"
import { formatMoney } from "@/lib/money"

export const PER_PAGE = 20

// Times are shown in Nigerian time
export const when = (d?: Date | null) =>
  d ? d.toLocaleString("en-GB", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Never"
export const dayOf = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", weekday: "long", day: "numeric", month: "long" })
export const timeOf = (d: Date) => d.toLocaleTimeString("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" })

export type Query = Record<string, string | undefined>

export const href = (base: string, query: Query) => {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) if (v) params.set(k, v)
  const text = params.toString()
  return text ? `${base}?${text}` : base
}

export const pageOf = (value?: string) => Math.max(1, Number.parseInt(value ?? "", 10) || 1)

/** Search box and filter chips, the same on every list page. */
export function Toolbar({ base, query, placeholder, filters, name = "filter", count }: {
  base: string; query: Query; placeholder: string; filters?: [string, string][]; name?: string; count: number
}) {
  const active = query[name] ?? ""
  return (
    <div className="ad-tools">
      <form action={base} role="search" className="ad-searchbar">
        <Search className="h-4 w-4" aria-hidden="true" />
        <input type="search" name="q" defaultValue={query.q} key={query.q} aria-label={placeholder} placeholder={placeholder} />
        {Object.entries(query).map(([k, v]) => (k !== "q" && k !== "page" && v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
        <button type="submit">Search</button>
      </form>
      {filters && (
        <nav aria-label="Filter" className="ad-chips">
          {filters.map(([value, label]) => (
            <Link key={value} href={href(base, { ...query, [name]: value, page: undefined })} aria-current={active === value ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
      )}
      <p className="ad-count">{count} {count === 1 ? "result" : "results"}{query.q ? ` for "${query.q}"` : ""}</p>
    </div>
  )
}

export function Pager({ base, query, page, count }: { base: string; query: Query; page: number; count: number }) {
  const pages = Math.ceil(count / PER_PAGE)
  if (pages <= 1) return null
  const link = (to: number, label: string, Icon: LucideIcon) =>
    to >= 1 && to <= pages
      ? <Link href={href(base, { ...query, page: String(to) })} aria-label={label}><Icon className="h-4 w-4" /></Link>
      : <span aria-hidden="true"><Icon className="h-4 w-4" /></span>
  return (
    <nav aria-label="Pages" className="ad-pager">
      {link(page - 1, "Previous page", ChevronLeft)}
      <b>Page {page} of {pages}</b>
      {link(page + 1, "Next page", ChevronRight)}
    </nav>
  )
}

export function Avatar({ name }: { name: string }) {
  const hue = [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 4
  return <span className="ad-avatar" data-hue={hue} aria-hidden="true">{name.trim().charAt(0).toUpperCase() || "?"}</span>
}

export function Badge({ tone, children }: { tone?: string; children: React.ReactNode }) {
  return <em className="ad-badge" data-tone={tone?.toLowerCase()}>{children}</em>
}

export function Empty({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text?: string }) {
  return (
    <div className="ad-empty">
      <span><Icon className="h-6 w-6" /></span>
      <strong>{title}</strong>
      {text && <p>{text}</p>}
    </div>
  )
}

export function Stat({ label, value, href: to, icon: Icon, tone }: { label: string; value: React.ReactNode; href?: string; icon?: LucideIcon; tone?: string }) {
  const inside = (
    <>
      <span className="ad-stat-label">{label}{Icon && <Icon className="h-4 w-4" />}</span>
      <strong>{value}</strong>
    </>
  )
  return to ? <Link href={to} className="ad-stat" data-tone={tone}>{inside}</Link> : <div className="ad-stat" data-tone={tone}>{inside}</div>
}

export function Amounts({ rows }: { rows: { currency: string; amount: number }[] }) {
  return rows.length ? <>{rows.map((r) => <span key={r.currency} className="block">{formatMoney(r.amount, r.currency)}</span>)}</> : <>0</>
}

export type Row = { id: string; type: string; detail: string; createdAt: Date; userId: string | null; who?: string }

export const ICONS: Record<string, LucideIcon> = {
  signup: UserPlus, login: LogIn, client: Users, invoice: Receipt, payment: Wallet, proposal: FileText,
  request: Inbox, project: Briefcase, feedback: MessageSquare, admin: ShieldCheck, "admin-failed": ShieldAlert,
}

/** Activity, grouped under the day it happened. */
export function Feed({ rows }: { rows: Row[] }) {
  if (!rows.length) return <Empty icon={Inbox} title="Nothing here yet" text="Actions show up the moment they happen." />
  const days = new Map<string, Row[]>()
  for (const r of rows) days.set(dayOf(r.createdAt), [...(days.get(dayOf(r.createdAt)) ?? []), r])
  return (
    <>
      {[...days].map(([day, items]) => (
        <section key={day}>
          <h3 className="ad-day">{day}</h3>
          <ul className="ad-rows">
            {items.map((r) => {
              const Icon = ICONS[r.type] ?? Inbox
              return (
                <li key={r.id}>
                  <span className="ad-icon" data-tone={r.type}><Icon className="h-4 w-4" /></span>
                  <div>
                    <strong>{r.detail}</strong>
                    <span>{r.userId && r.who ? <Link href={`/admin/users/${r.userId}`}>{r.who}</Link> : r.who ?? "Deleted account"}</span>
                  </div>
                  <time>{timeOf(r.createdAt)}</time>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
