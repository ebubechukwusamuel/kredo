import Link from "next/link"
import { redirect } from "next/navigation"
import { Check, RotateCcw, Timer } from "lucide-react"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { daysLeft, leftLabel } from "@/lib/countdown"
import { markDelivered, reopenProject, setDeadline } from "@/app/actions/countdown"

const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" })

export default async function CountdownPage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const projects = await prisma.project.findMany({
    where: { userId: session.user.id, status: { in: ["ACTIVE", "ON_HOLD", "COMPLETED"] } },
    include: { client: { select: { name: true } } },
    orderBy: [{ deadline: "asc" }],
  })
  const running = projects.filter((p) => p.status !== "COMPLETED")
  const delivered = projects.filter((p) => p.status === "COMPLETED")
  const now = new Date()

  return (
    <div className="page-shell page-stack max-w-5xl">
      <div>
        <h1 className="page-title">Countdown</h1>
        <p className="page-description">The clock starts by itself when a client&apos;s first payment is confirmed.</p>
      </div>

      {running.length === 0 && (
        <div className="tile flex flex-col items-center gap-3 p-8 text-center">
          <Timer className="h-8 w-8 text-[#7C9BFF]" />
          <p className="max-w-sm text-sm text-white/70">Nothing is counting down yet. Send an invoice with the number of days you need, then confirm the first payment.</p>
          <Link href="/invoices/new" className="rounded-full bg-[#2F5BFF] px-5 py-2.5 text-sm font-semibold text-white">New invoice</Link>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {running.map((p) => {
          const left = p.deadline ? daysLeft(p.deadline, now) : null
          const start = p.startDate ?? p.createdAt
          const used = p.deadline ? Math.min(100, Math.max(0, ((now.getTime() - start.getTime()) / Math.max(p.deadline.getTime() - start.getTime(), 1)) * 100)) : 0
          const color = left === null ? "#7C9BFF" : left < 0 ? "#FF5A36" : left <= 3 ? "#FFB800" : "#4F7BFF"
          return (
            <article key={p.id} className="tile min-w-0 space-y-3 p-5">
              <div className="min-w-0">
                <Link href={`/projects/${p.id}`} className="block break-words text-base font-bold text-white">{p.name}</Link>
                <p className="text-xs text-white/50">{p.client.name}</p>
              </div>
              <p className="text-3xl font-extrabold" style={{ color }}>{left === null ? "No date yet" : leftLabel(left)}</p>
              <div className="h-3 overflow-hidden rounded-full bg-[#1f2024]" role="img" aria-label={`${Math.round(used)}% of the time used`}>
                <div className="h-full rounded-full" style={{ width: `${used}%`, background: color }} />
              </div>
              <p className="flex justify-between gap-3 text-xs text-white/45">
                <span>Started {shortDate(start)}</span>
                {p.deadline && <span>Due {shortDate(p.deadline)}</span>}
              </p>
              <form action={setDeadline.bind(null, p.id)} className="flex gap-2">
                <input type="date" name="deadline" required defaultValue={p.deadline?.toISOString().slice(0, 10)} aria-label={`Due date for ${p.name}`} className="h-11 min-w-0 flex-1 rounded-full bg-[#1f2024] px-4 text-sm text-white" />
                <button type="submit" className="h-11 shrink-0 rounded-full bg-white/[0.08] px-4 text-sm font-semibold text-white">Change date</button>
              </form>
              <form action={markDelivered.bind(null, p.id)}>
                <button type="submit" className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#2F5BFF] text-sm font-semibold text-white">
                  <Check className="h-4 w-4" /> Mark as delivered
                </button>
              </form>
            </article>
          )
        })}
      </div>

      {delivered.length > 0 && (
        <section className="tile p-5">
          <h2 className="mb-3 text-lg font-bold text-white">Delivered</h2>
          <ul className="divide-y divide-white/[0.06]">
            {delivered.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{p.name}</p>
                  <p className="text-xs text-white/45">{p.client.name}{p.completedAt ? `, ${shortDate(p.completedAt)}` : ""}</p>
                </div>
                <form action={reopenProject.bind(null, p.id)}>
                  <button type="submit" aria-label={`Reopen ${p.name}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.08] text-white/70"><RotateCcw className="h-4 w-4" /></button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
