import Link from "next/link"
import { prisma } from "@/lib/db"
import { setFeedbackDone } from "@/app/actions/admin"
import { Title, when } from "@/components/admin/parts"

export default async function AdminFeedback() {
  const items = await prisma.feedback.findMany({ orderBy: [{ doneAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }], take: 200, include: { user: { select: { name: true, email: true } } } })
  return (
    <>
      <Title title="Feedback" sub="What users told you from inside Kredo." />
      <section className="ad-card">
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
