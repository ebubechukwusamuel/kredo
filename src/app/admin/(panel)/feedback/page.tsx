import Link from "next/link"
import { Star, MessageSquare, Lightbulb, Check, RotateCcw } from "lucide-react"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { contains } from "@/lib/admin-data"
import { setFeedbackDone, setRatingShown } from "@/app/actions/admin"
import { Avatar, Badge, Empty, Pager, PER_PAGE, Toolbar, href, pageOf, when } from "@/components/admin/parts"
import type { Prisma } from "@/generated/prisma/client"

export default async function AdminFeedback(props: { searchParams: Promise<{ q?: string; filter?: string; page?: string; tab?: string }> }) {
  await requireAdmin()
  const query = await props.searchParams
  const q = query.q?.trim() ?? ""
  const page = pageOf(query.page)
  const ratingsTab = query.tab === "ratings"
  const person = { OR: [{ name: contains(q) }, { email: contains(q) }] }

  const messageWhere: Prisma.FeedbackWhereInput = {
    ...(query.filter === "open" ? { doneAt: null } : query.filter === "done" ? { doneAt: { not: null } } : {}),
    ...(q ? { AND: [{ OR: [{ message: contains(q) }, { user: person }] }] } : {}),
  }
  const ratingWhere: Prisma.RatingWhereInput = {
    ...(query.filter === "shown" ? { approved: true } : query.filter === "waiting" ? { mayShow: true, approved: false } : query.filter === "low" ? { stars: { lte: 3 } } : {}),
    ...(q ? { OR: [{ comment: contains(q) }, { wish: contains(q) }, { user: person }] } : {}),
  }

  const [open, totalMessages, spread] = await Promise.all([
    prisma.feedback.count({ where: { doneAt: null } }),
    prisma.feedback.count(),
    prisma.rating.groupBy({ by: ["stars"], _count: true }),
  ])
  const rated = spread.reduce((sum, s) => sum + s._count, 0)
  const average = rated ? (spread.reduce((sum, s) => sum + s.stars * s._count, 0) / rated).toFixed(1) : null

  const count = ratingsTab ? await prisma.rating.count({ where: ratingWhere }) : await prisma.feedback.count({ where: messageWhere })
  const window = { take: PER_PAGE, skip: (page - 1) * PER_PAGE }
  const user = { select: { name: true, email: true } }
  const ratings = ratingsTab ? await prisma.rating.findMany({ where: ratingWhere, orderBy: { updatedAt: "desc" }, ...window, include: { user } }) : []
  const items = ratingsTab ? [] : await prisma.feedback.findMany({ where: messageWhere, orderBy: { createdAt: "desc" }, ...window, include: { user } })

  return (
    <div className="ad-split">
      <section className="ad-card ad-score">
        <p>Average rating</p>
        <strong>{average ?? "0.0"}</strong>
        <span className="ad-stars">{"★".repeat(Math.round(Number(average ?? 0)))}<i>{"★".repeat(5 - Math.round(Number(average ?? 0)))}</i></span>
        <small>{rated} {rated === 1 ? "rating" : "ratings"} · {open} open {open === 1 ? "message" : "messages"}</small>
        <ul>
          {[5, 4, 3, 2, 1].map((n) => {
            const c = spread.find((s) => s.stars === n)?._count ?? 0
            return <li key={n}><b>{n}</b><span><i style={{ width: `${rated ? (c / rated) * 100 : 0}%` }} /></span><b>{c}</b></li>
          })}
        </ul>
      </section>
      <div>
        <nav aria-label="Kind" className="ad-tabs">
          <Link href="/admin/feedback" aria-current={ratingsTab ? undefined : "page"}><MessageSquare className="h-4 w-4" />Messages ({totalMessages})</Link>
          <Link href={href("/admin/feedback", { tab: "ratings" })} aria-current={ratingsTab ? "page" : undefined}><Star className="h-4 w-4" />Ratings ({rated})</Link>
        </nav>
        <Toolbar base="/admin/feedback" query={query} count={count} placeholder={ratingsTab ? "Search comments or people" : "Search messages or people"}
          filters={ratingsTab ? [["", "All"], ["waiting", "Waiting for approval"], ["shown", "On home page"], ["low", "3 stars or less"]] : [["", "All"], ["open", "Open"], ["done", "Done"]]} />
        <section className="ad-card">
          {!ratingsTab && !items.length && <Empty icon={MessageSquare} title="No messages here" text="What users write from inside Kredo shows here." />}
          {ratingsTab && !ratings.length && <Empty icon={Star} title="No ratings here" text="Users are asked after a sent invoice, a payment or a week." />}
          <ul className="ad-rows ad-top">
            {items.map((f) => (
              <li key={f.id} data-done={!!f.doneAt}>
                <Avatar name={f.user.name || f.user.email} />
                <div>
                  <strong><Link href={`/admin/users/${f.userId}`}>{f.user.name || f.user.email}</Link></strong>
                  <p className="ad-text">{f.message}</p>
                  <span className="ad-meta"><Badge tone={f.doneAt ? "confirmed" : "pending"}>{f.doneAt ? "done" : "open"}</Badge>{when(f.createdAt)}</span>
                </div>
                <form action={setFeedbackDone.bind(null, f.id, !f.doneAt)}>
                  <button type="submit" className="ad-pill">{f.doneAt ? <><RotateCcw className="h-3.5 w-3.5" />Reopen</> : <><Check className="h-3.5 w-3.5" />Mark done</>}</button>
                </form>
              </li>
            ))}
            {ratings.map((r) => (
              <li key={r.userId}>
                <Avatar name={r.user.name || r.user.email} />
                <div>
                  <strong><Link href={`/admin/users/${r.userId}`}>{r.user.name || r.user.email}</Link></strong>
                  <span className="ad-stars" aria-label={`${r.stars} out of 5`}>{"★".repeat(r.stars)}<i>{"★".repeat(5 - r.stars)}</i></span>
                  {r.comment && <p className="ad-text">{r.comment}</p>}
                  {r.wish && <p className="ad-wish"><Lightbulb className="h-3.5 w-3.5" />{r.wish}</p>}
                  <span className="ad-meta"><Badge tone={r.approved ? "confirmed" : r.mayShow ? "pending" : undefined}>{r.approved ? "on home page" : r.mayShow ? "agreed to be shown" : "private"}</Badge>{when(r.updatedAt)}</span>
                </div>
                {r.mayShow && <form action={setRatingShown.bind(null, r.userId, !r.approved)}><button type="submit" className="ad-pill">{r.approved ? "Hide" : "Show on home page"}</button></form>}
              </li>
            ))}
          </ul>
          <Pager base="/admin/feedback" query={query} page={page} count={count} />
        </section>
      </div>
    </div>
  )
}
