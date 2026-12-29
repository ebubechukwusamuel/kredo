import { requireAdmin } from "@/lib/admin"
import Link from "next/link"
import { prisma } from "@/lib/db"
import { setFeedbackDone, setRatingShown } from "@/app/actions/admin"
import { Title, when } from "@/components/admin/parts"

export default async function AdminFeedback() {
  await requireAdmin()
  const items = await prisma.feedback.findMany({ orderBy: [{ doneAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }], take: 200, include: { user: { select: { name: true, email: true } } } })
  const ratings = await prisma.rating.findMany({ orderBy: { updatedAt: "desc" }, take: 200, include: { user: { select: { name: true, email: true } } } })
  const average = ratings.length ? (ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length).toFixed(1) : null
  return (
    <>
      <Title title="Feedback" sub="What users told you from inside Kredo." />
      <section className="ad-card">
        <h2>Ratings{average ? `: ${average} out of 5 from ${ratings.length}` : ""}</h2>
        {!ratings.length && <p className="ad-empty">No ratings yet.</p>}
        <ul className="ad-list">
          {ratings.map((r) => (
            <li key={r.userId}>
              <div>
                <strong aria-label={`${r.stars} out of 5`}>{"★".repeat(r.stars)}{"☆".repeat(5 - r.stars)}</strong>
                {r.comment && <p className="ad-text">{r.comment}</p>}
                {r.wish && <p className="ad-text">Wants next: {r.wish}</p>}
                <span><Link href={`/admin/users/${r.userId}`}>{r.user.name || r.user.email}</Link> · {when(r.updatedAt)} · {r.approved ? "on the home page" : r.mayShow ? "agreed to be shown" : "private"}</span>
              </div>
              {r.mayShow && <form action={setRatingShown.bind(null, r.userId, !r.approved)}><button type="submit">{r.approved ? "Hide" : "Show on home page"}</button></form>}
            </li>
          ))}
        </ul>
      </section>
      <section className="ad-card">
        <h2>Messages from users</h2>
        {!items.length && <p className="ad-empty">No feedback yet.</p>}
        <ul className="ad-list">
          {items.map((f) => (
            <li key={f.id} data-done={!!f.doneAt}>
              <div><p className="ad-text">{f.message}</p><span><Link href={`/admin/users/${f.userId}`}>{f.user.name || f.user.email}</Link> · {when(f.createdAt)}</span></div>
              <form action={setFeedbackDone.bind(null, f.id, !f.doneAt)}><button type="submit">{f.doneAt ? "Reopen" : "Mark done"}</button></form>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
