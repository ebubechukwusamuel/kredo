import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { deleteMessage, sendMessage } from "@/app/actions/admin"
import { Title, when } from "@/components/admin/parts"

export default async function AdminMessages(props: { searchParams: Promise<{ sent?: string }> }) {
  await requireAdmin()
  const { sent } = await props.searchParams
  const [messages, users] = await Promise.all([
    prisma.message.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { user: { select: { email: true } }, _count: { select: { reads: true } } } }),
    prisma.user.findMany({ orderBy: { email: "asc" }, select: { id: true, email: true } }),
  ])
  return (
    <>
      <Title title="Messages" sub="It shows at the top of their Kredo, and as a phone notification if they switched those on." />
      {sent && <p role="status" className="ad-ok">Message sent.</p>}
      <section className="ad-card">
        <form action={sendMessage} className="ad-form">
          <label>To<select name="userId" defaultValue=""><option value="">Everyone ({users.length})</option>{users.map((u) => <option key={u.id} value={u.id}>{u.email}</option>)}</select></label>
          <input name="title" required maxLength={80} placeholder="Title" aria-label="Title" />
          <textarea name="body" required maxLength={1000} rows={5} placeholder="Message" aria-label="Message" />
          <label><input type="checkbox" name="email" /> Also send it by email</label>
          <button type="submit">Send message</button>
        </form>
      </section>
      <section className="ad-card">
        <h2>Sent</h2>
        {!messages.length && <p className="ad-empty">Nothing sent yet.</p>}
        <ul className="ad-list">
          {messages.map((m) => (
            <li key={m.id}>
              <div><strong>{m.title}</strong><p className="ad-text">{m.body}</p><span>To {m.user?.email ?? "everyone"} · {when(m.createdAt)} · closed by {m._count.reads}</span></div>
              <form action={deleteMessage.bind(null, m.id)}><button type="submit">Remove</button></form>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
