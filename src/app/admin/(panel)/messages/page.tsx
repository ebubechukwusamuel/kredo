import { Send, Trash2, Eye } from "lucide-react"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { notAdmin } from "@/lib/admin-email"
import { contains } from "@/lib/admin-data"
import { deleteMessage, sendMessage } from "@/app/actions/admin"
import { Badge, Empty, Pager, PER_PAGE, Toolbar, pageOf, when } from "@/components/admin/parts"
import type { Prisma } from "@/generated/prisma/client"

export default async function AdminMessages(props: { searchParams: Promise<{ q?: string; filter?: string; page?: string; sent?: string }> }) {
  await requireAdmin()
  const { sent, ...query } = await props.searchParams
  const q = query.q?.trim() ?? ""
  const page = pageOf(query.page)
  const where: Prisma.MessageWhereInput = {
    ...(query.filter === "all" ? { userId: null } : query.filter === "one" ? { userId: { not: null } } : {}),
    ...(q ? { AND: [{ OR: [{ title: contains(q) }, { body: contains(q) }, { user: { email: contains(q) } }] }] } : {}),
  }
  const [count, messages, users] = await Promise.all([
    prisma.message.count({ where }),
    prisma.message.findMany({ where, orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE, include: { user: { select: { email: true } }, _count: { select: { reads: true } } } }),
    prisma.user.findMany({ where: notAdmin(), orderBy: { email: "asc" }, select: { id: true, email: true } }),
  ])
  return (
    <div className="ad-split">
      <section className="ad-card ad-compose">
        <header><h2>New message</h2></header>
        {sent && <p role="status" className="ad-ok">Message sent.</p>}
        <form action={sendMessage} className="ad-form">
          <label>To<select name="userId" defaultValue=""><option value="">Everyone ({users.length})</option>{users.map((u) => <option key={u.id} value={u.id}>{u.email}</option>)}</select></label>
          <label>Title<input name="title" required maxLength={80} placeholder="For example: New feature" /></label>
          <label>Message<textarea name="body" required maxLength={1000} rows={6} placeholder="Write here" /></label>
          <label className="ad-check"><input type="checkbox" name="email" /> Also send it by email</label>
          <button type="submit"><Send className="h-4 w-4" />Send message</button>
        </form>
        <p className="ad-note">It shows at the top of their Kredo, and as a phone notification if they switched those on.</p>
      </section>
      <div>
        <Toolbar base="/admin/messages" query={query} count={count} placeholder="Search sent messages" filters={[["", "All"], ["all", "To everyone"], ["one", "To one person"]]} />
        <section className="ad-card">
          {!messages.length && <Empty icon={Send} title="Nothing sent" text="Your messages will be listed here." />}
          <ul className="ad-rows ad-top">
            {messages.map((m) => (
              <li key={m.id}>
                <span className="ad-icon" data-tone="signup"><Send className="h-4 w-4" /></span>
                <div>
                  <strong>{m.title}</strong>
                  <p className="ad-text">{m.body}</p>
                  <span className="ad-meta"><Badge>{m.user?.email ?? "everyone"}</Badge>{when(m.createdAt)}<Eye className="h-3.5 w-3.5" />closed by {m._count.reads}</span>
                </div>
                <form action={deleteMessage.bind(null, m.id)}><button type="submit" className="ad-round" aria-label={`Remove ${m.title}`}><Trash2 className="h-4 w-4" /></button></form>
              </li>
            ))}
          </ul>
          <Pager base="/admin/messages" query={query} page={page} count={count} />
        </section>
      </div>
    </div>
  )
}
