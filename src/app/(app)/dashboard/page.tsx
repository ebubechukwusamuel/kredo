import Link from "next/link"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { userCurrency } from "@/lib/currency"
import { confirmedTotal } from "@/lib/payments"
import { ArrowUpRight, Play } from "lucide-react"
import { InvoiceTiles, type TileInvoice } from "@/components/dashboard/invoice-tiles"

type Money = { amount: number; currency: string; date: Date }

const monthKey = (d: Date) => d.getUTCFullYear() * 12 + d.getUTCMonth()
const dayLabel = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })

function hours(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h ? `${h}h ${m}m` : `${m}m`
}

// Big figure in the user's currency; anything in other currencies is listed underneath
function split(rows: { amount: number; currency: string }[], main: string) {
  const totals = new Map<string, number>()
  for (const r of rows) totals.set(r.currency, (totals.get(r.currency) ?? 0) + r.amount)
  const first = totals.has(main) || totals.size === 0 ? main : [...totals.keys()][0]
  const others = [...totals].filter(([c]) => c !== first).map(([c, a]) => formatMoney(a, c))
  return { code: first, value: totals.get(first) ?? 0, others }
}

const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n)

function Sparkline({ points, color, label }: { points: number[]; color: string; label: string }) {
  const max = Math.max(...points, 1)
  const xy = points.map((p, i) => [6 + (i * 188) / (points.length - 1), 62 - (p / max) * 46] as const)
  const line = xy.map(([x, y], i) => {
    if (i === 0) return `M${x} ${y}`
    const [px, py] = xy[i - 1]
    const mid = (px + x) / 2
    return `C${mid} ${py} ${mid} ${y} ${x} ${y}`
  }).join(" ")
  const [lx, ly] = xy[xy.length - 1]
  return (
    <div className="relative my-3 min-h-[70px] flex-1" role="img" aria-label={label}>
      <svg viewBox="0 0 200 70" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={line} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      </svg>
      <span className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#2a2b30]" style={{ left: `${lx / 2}%`, top: `${(ly / 70) * 100}%`, background: color }} />
      <span className="absolute right-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-black" style={{ top: `calc(${(ly / 70) * 100}% - 26px)`, background: color }}>
        {compact(points[points.length - 1])} this month
      </span>
    </div>
  )
}

export default async function DashboardPage() {
  const session = await auth()
  const userId = session!.user!.id!
  const currency = await userCurrency(userId)
  const now = new Date()

  const [invoices, expenses, projects, timeEntries, clientCount, projectCount, proposalCount, requestCount, activeTimer] = await Promise.all([
    prisma.invoice.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { client: { select: { name: true } }, payments: { select: { status: true, amount: true, confirmedAt: true, date: true } } },
    }),
    prisma.expense.findMany({ where: { userId }, select: { amount: true, currency: true, date: true } }),
    prisma.project.findMany({ where: { userId, deadline: { not: null }, status: { in: ["ACTIVE", "ON_HOLD"] } }, select: { id: true, name: true, deadline: true } }),
    prisma.timeEntry.findMany({ where: { userId, date: { gte: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)) } }, select: { duration: true, billable: true } }),
    prisma.client.count({ where: { userId } }),
    prisma.project.count({ where: { userId } }),
    prisma.proposal.count({ where: { userId } }),
    prisma.projectRequest.count({ where: { userId, status: "PENDING" } }),
    prisma.timeEntry.findFirst({ where: { userId, endedAt: null }, include: { project: { select: { name: true } } } }),
  ])

  const received: Money[] = []
  const owed: Money[] = []
  const tiles: TileInvoice[] = []
  const due: { date: Date; title: string; href: string }[] = []

  for (const inv of invoices) {
    const paidSoFar = confirmedTotal(inv.payments)
    for (const p of inv.payments) {
      if (p.status === "CONFIRMED") received.push({ amount: p.amount, currency: inv.currency, date: p.confirmedAt ?? p.date })
    }
    // Invoices marked paid without a payment record still count
    if (inv.status === "PAID" && paidSoFar === 0) received.push({ amount: inv.total, currency: inv.currency, date: inv.paidAt ?? inv.updatedAt })

    const unpaid = ["SENT", "VIEWED", "PARTIAL", "OVERDUE"].includes(inv.status)
    const balance = Math.max(inv.total - paidSoFar, 0)
    if (unpaid && balance > 0) {
      owed.push({ amount: balance, currency: inv.currency, date: inv.createdAt })
      if (inv.dueDate) due.push({ date: inv.dueDate, title: `${inv.number} due, ${inv.client.name}`, href: `/invoices/${inv.id}` })
    }
    const late = unpaid && inv.dueDate && inv.dueDate < now
    const status = late ? "OVERDUE" : inv.status
    const words: Record<string, string> = { DRAFT: "Draft", SENT: "Sent", VIEWED: "Seen by client", PARTIAL: "Part paid", PAID: "Paid", OVERDUE: "Overdue", CANCELLED: "Cancelled" }
    tiles.push({
      id: inv.id,
      number: inv.number,
      client: inv.client.name,
      amount: formatMoney(inv.total, inv.currency),
      status,
      group: inv.status === "PAID" ? "paid" : unpaid ? "unpaid" : "other",
      note: unpaid && inv.dueDate ? `${words[status]}, due ${dayLabel(inv.dueDate)}` : words[status],
    })
  }
  for (const p of projects) due.push({ date: p.deadline!, title: `${p.name} deadline`, href: `/projects/${p.id}` })

  const thisMonth = monthKey(now)
  const series = (rows: Money[], code: string) =>
    Array.from({ length: 6 }, (_, i) => rows.filter((r) => r.currency === code && monthKey(r.date) === thisMonth - 5 + i).reduce((s, r) => s + r.amount, 0))

  const cost: Money[] = expenses
  const columns = [
    { title: "Money in", rows: received, color: "#FFB800", href: "/invoices", foot: "Confirmed payments" },
    { title: "Still owed", rows: owed, color: "#FF7A5C", href: "/invoices", foot: "By date invoiced" },
    { title: "Money out", rows: cost, color: "#7C9BFF", href: "/expenses", foot: "Expenses" },
  ].map((c) => {
    const total = split(c.rows, currency)
    return { ...c, total, points: series(c.rows, total.code) }
  })

  const inMain = split(received, currency)
  const owedMain = owed.filter((r) => r.currency === inMain.code).reduce((s, r) => s + r.amount, 0)
  const collected = inMain.value + owedMain > 0 ? Math.round((inMain.value / (inMain.value + owedMain)) * 100) : 0

  const worked = timeEntries.reduce((s, t) => s + t.duration, 0)
  const billable = timeEntries.filter((t) => t.billable).reduce((s, t) => s + t.duration, 0)

  // Calendar for the current month, weeks starting on Sunday
  const year = now.getUTCFullYear()
  const month = now.getUTCMonth()
  const lead = new Date(Date.UTC(year, month, 1)).getUTCDay()
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cells = Math.ceil((lead + days) / 7) * 7
  const marked = new Set(due.filter((d) => d.date.getUTCFullYear() === year && d.date.getUTCMonth() === month).map((d) => d.date.getUTCDate()))
  const today = new Date(Date.UTC(year, month, now.getUTCDate()))
  const upcoming = due.filter((d) => d.date >= today).sort((a, b) => +a.date - +b.date).slice(0, 3)

  const counts = [
    { label: "Clients", value: clientCount, href: "/clients" },
    { label: "Projects", value: projectCount, href: "/projects" },
    { label: "Proposals", value: proposalCount, href: "/proposals" },
    { label: "New requests", value: requestCount, href: "/requests" },
  ]
  const ring = 2 * Math.PI * 46

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {clientCount === 0 && (
        <div className="tile flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-white/80">Add your first client, then you can send proposals and invoices.</p>
          <Link href="/clients/new" className="rounded-full bg-[#2F5BFF] px-5 py-2.5 text-sm font-semibold text-white">Add your first client</Link>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="tile flex flex-col p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h1 className="text-lg font-bold text-white">Money</h1>
            <span className="rounded-full bg-white/[0.07] px-4 py-2 text-xs font-semibold text-white/70">Last 6 months</span>
          </div>
          <div className="grid flex-1 gap-5 sm:grid-cols-3">
            {columns.map((c) => (
              <Link key={c.title} href={c.href} className="group flex min-w-0 flex-col">
                <p className="flex items-center justify-between text-sm font-semibold text-white/80">
                  {c.title}
                  <ArrowUpRight className="h-4 w-4 text-white/35 group-hover:text-white" />
                </p>
                <Sparkline points={c.points} color={c.color} label={`${c.title} by month, last six months`} />
                <p className="break-words text-2xl font-extrabold tracking-tight text-white 2xl:text-3xl">{formatMoney(c.total.value, c.total.code)}</p>
                <p className="mt-1 text-xs text-white/45">{c.total.others.length ? `Also ${c.total.others.join(", ")}` : c.foot}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-[22px] bg-[#2F5BFF] p-5 text-white">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-lg font-bold">Due dates</h2>
            <p className="text-sm font-semibold text-white/80">{now.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</p>
          </div>
          <div className="md:flex md:items-start md:gap-5 lg:block">
          <div className="mx-auto grid w-full max-w-sm shrink-0 grid-cols-7 gap-y-1.5 text-center text-[11px]">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="font-semibold text-white/60">{d}</span>)}
            {Array.from({ length: cells }, (_, i) => {
              const d = new Date(Date.UTC(year, month, i - lead + 1))
              const n = d.getUTCDate()
              const inMonth = d.getUTCMonth() === month
              const isToday = inMonth && n === now.getUTCDate()
              return (
                <span key={i} aria-current={isToday ? "date" : undefined} className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-full font-semibold ${!inMonth ? "border border-dashed border-white/30 text-white/40" : isToday ? "bg-[#FFB800] text-black" : "bg-black/25"}`}>
                  {n}
                  {inMonth && marked.has(n) && <span className="absolute -bottom-0.5 h-2 w-2 rounded-full bg-[#FF5A36] ring-2 ring-[#2F5BFF]" />}
                </span>
              )
            })}
          </div>
          <div className="mt-4 min-w-0 flex-1 space-y-1.5 md:mt-0 lg:mt-4">
            {upcoming.length === 0 && <p className="text-xs text-white/75">Nothing due. Invoice due dates and project deadlines show here.</p>}
            {upcoming.map((u) => (
              <Link key={u.href + u.title} href={u.href} className="flex items-center justify-between gap-2 rounded-xl bg-black/20 px-3 py-2 text-xs font-semibold hover:bg-black/30">
                <span className="truncate">{u.title}</span>
                <span className="shrink-0 text-white/75">{dayLabel(u.date)}</span>
              </Link>
            ))}
          </div>
          </div>
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="tile flex flex-col items-center p-5">
          <h2 className="self-start text-lg font-bold text-white">Collected</h2>
          <div className="relative mt-2 h-36 w-36">
            <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
              <circle cx="55" cy="55" r="46" fill="none" stroke="#1f2024" strokeWidth="11" />
              <circle cx="55" cy="55" r="46" fill="none" stroke="#FFB800" strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(collected / 100) * ring} ${ring}`} opacity={collected ? 1 : 0} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-white">{collected}%</span>
              <span className="text-[11px] text-white/50">of money billed</span>
            </div>
          </div>
        </section>

        <section className="tile flex flex-col justify-between gap-4 p-5">
          <div>
            <h2 className="text-lg font-bold text-white">Time this month</h2>
            <p className="mt-2 text-3xl font-extrabold text-white">{hours(worked)}</p>
          </div>
          <div>
            <div className="mb-2 flex justify-between text-xs text-white/55">
              <span>Billable</span>
              <span>{hours(billable)}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-[#1f2024]">
              <div className="h-full rounded-full bg-[#2F5BFF]" style={{ width: worked ? `${(billable / worked) * 100}%` : 0 }} />
            </div>
          </div>
          <Link href="/time" className="flex items-center justify-between gap-2 rounded-2xl bg-[#1f2024] px-4 py-3 text-sm font-semibold text-white">
            <span className="truncate">{activeTimer ? `Timer running: ${activeTimer.project?.name ?? "General work"}` : "Start a timer"}</span>
            <Play className={`h-4 w-4 shrink-0 ${activeTimer ? "fill-[#FFB800] text-[#FFB800]" : ""}`} />
          </Link>
        </section>

        <section className="grid grid-cols-2 gap-3">
          {counts.map((c) => (
            <Link key={c.label} href={c.href} className="tile flex min-h-[104px] flex-col justify-between p-4 hover:bg-[#32333a]">
              <span className="text-xs font-semibold text-white/55">{c.label}</span>
              <span className="text-3xl font-extrabold text-white">{c.value}</span>
            </Link>
          ))}
        </section>
      </div>

      <InvoiceTiles invoices={tiles} />
    </div>
  )
}
