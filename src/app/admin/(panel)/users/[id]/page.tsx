import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { isAdminEmail, requireAdmin } from "@/lib/admin"
import { formatMoney } from "@/lib/money"
import { moneyTotals, recentActivity } from "@/lib/admin-data"
import { deleteUser, sendMessage, setSuspended } from "@/app/actions/admin"
import { Amounts, Avatar, Badge, Feed, Stat, when } from "@/components/admin/parts"
import { ArrowLeft, Users, Receipt, FileText, Briefcase, Inbox, ChevronDown } from "lucide-react"

export default async function AdminUser(props: { params: Promise<{ id: string }>; searchParams: Promise<{ wrong?: string }> }) {
  await requireAdmin()
  const { id } = await props.params
  const { wrong } = await props.searchParams
  const user = await prisma.user.findUnique({
    where: { id },
    // never select the password hash into a page
    omit: { password: true },
    include: {
      clients: { orderBy: { createdAt: "desc" } },
      invoices: { orderBy: { createdAt: "desc" }, include: { client: true, payments: { orderBy: { createdAt: "desc" }, include: { proof: { select: { paymentId: true } } } } } },
      proposals: { orderBy: { createdAt: "desc" }, include: { client: true } },
      projects: { orderBy: { createdAt: "desc" }, include: { client: true } },
      projectRequests: { orderBy: { createdAt: "desc" }, include: { files: { select: { id: true, name: true } } } },
    },
  })
  // The admin account is not a user
  if (!user || isAdminEmail(user.email)) notFound()
  const [money, activity] = await Promise.all([moneyTotals(id), recentActivity(40, { userId: id })])
  const self = isAdminEmail(user.email)
  const link = `/${user.slug || "freelancer"}`

  const group = (title: string, count: number, Icon: typeof Users, children: React.ReactNode) => (
    <details className="ad-card ad-fold">
      <summary><span className="ad-icon" data-tone="signup"><Icon className="h-4 w-4" /></span>{title}<b>{count}</b><ChevronDown className="h-4 w-4" /></summary>
      {count ? <ul className="ad-rows ad-top">{children}</ul> : <p className="ad-note">None yet.</p>}
    </details>
  )

  return (
    <>
      <Link href="/admin/users" className="ad-pill ad-backlink"><ArrowLeft className="h-3.5 w-3.5" />All users</Link>
      <section className="ad-card ad-person">
        <Avatar name={user.name || user.email} />
        <div>
          <h1>{user.name || user.email} {user.suspendedAt && <Badge tone="rejected">suspended</Badge>}</h1>
          <p>{user.email}</p>
        </div>
      </section>
      <div className="ad-stats">
        <Stat label="Joined" value={<small>{when(user.createdAt)}</small>} />
        <Stat label="Last seen" value={<small>{when(user.lastSeenAt)}</small>} />
        <Stat label="Total invoiced" value={<Amounts rows={money.invoiced} />} />
        <Stat label="Confirmed paid" value={<Amounts rows={money.paid} />} />
      </div>

      <section className="ad-card">
        <header><h2>Profile</h2></header>
        <dl className="ad-facts">
          {[["Business", user.brandName], ["Phone", user.phone], ["Address", user.address], ["Currency", user.currency], ["Kind of work", user.workType], ["Bank", [user.bankName, user.bankAccountName, user.bankAccountNumber].filter(Boolean).join(", ")]].map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v || "Not given"}</dd></div>
          ))}
          {user.slug && <div><dt>Public page</dt><dd><Link href={`/${user.slug}`} target="_blank">/{user.slug}</Link></dd></div>}
        </dl>
      </section>

      {group("Clients", user.clients.length, Users, user.clients.map((c) => (
        <li key={c.id}><div><strong>{c.name}</strong><span>{[c.company, c.email, c.phone].filter(Boolean).join(" · ")}</span></div></li>
      )))}
      {group("Invoices", user.invoices.length, Receipt, user.invoices.map((i) => (
        <li key={i.id}>
          <div>
            <strong><Link href={`${link}/invoice/${i.id}`} target="_blank">{i.number}</Link> · {formatMoney(i.total, i.currency)}</strong>
            <span>{i.client.name} · {when(i.createdAt)}</span>
            {i.payments.map((p) => (
              <span key={p.id}>
                {formatMoney(p.amount, i.currency)} {p.status.toLowerCase()}
                {p.proof && <> · <a href={`/api/proof/${p.id}`} target="_blank">proof</a></>}
                {p.status === "CONFIRMED" && <> · <a href={`/api/receipt/${p.id}`} target="_blank">receipt</a></>}
              </span>
            ))}
          </div>
          <Badge>{i.status.toLowerCase()}</Badge>
        </li>
      )))}
      {group("Proposals", user.proposals.length, FileText, user.proposals.map((p) => (
        <li key={p.id}>
          <div>
            <strong>{p.title}{p.amount ? ` · ${formatMoney(p.amount, user.currency)}` : ""}</strong>
            <span>{p.client.name} · {when(p.createdAt)}</span>
            {p.content && <details><summary>Read it</summary><p className="ad-text">{p.content}</p></details>}
          </div>
          <Badge>{p.status.toLowerCase()}</Badge>
        </li>
      )))}
      {group("Projects", user.projects.length, Briefcase, user.projects.map((p) => (
        <li key={p.id}><div><strong>{p.name}</strong><span>{p.client.name}{p.deadline ? ` · due ${when(p.deadline)}` : ""}</span></div><Badge>{p.status.toLowerCase()}</Badge></li>
      )))}
      {group("Requests from their link", user.projectRequests.length, Inbox, user.projectRequests.map((r) => (
        <li key={r.id}>
          <div>
            <strong>{r.projectName}</strong>
            <span>{r.clientName} · {r.clientEmail} · {when(r.createdAt)}</span>
            {r.description && <p className="ad-text">{r.description}</p>}
            {r.files.map((f) => <span key={f.id}><a href={`/api/files/${f.id}`}>{f.name}</a></span>)}
          </div>
        </li>
      )))}

      <section className="ad-card"><header><h2>Their activity</h2></header><Feed rows={activity} /></section>

      {!self && (
        <>
          <section className="ad-card">
            <header><h2>Send them a message</h2></header>
            <form action={sendMessage} className="ad-form">
              <input type="hidden" name="userId" value={user.id} />
              <input name="title" required maxLength={80} placeholder="Title" aria-label="Title" />
              <textarea name="body" required maxLength={1000} rows={4} placeholder="Message" aria-label="Message" />
              <label><input type="checkbox" name="email" defaultChecked /> Also send it by email</label>
              <button type="submit">Send message</button>
            </form>
          </section>
          <section className="ad-card ad-danger">
            <h2>{user.suspendedAt ? "Restore this account" : "Suspend this account"}</h2>
            <p>{user.suspendedAt ? "They will be able to sign in again." : "They are signed out, cannot sign in, and their public pages stop working. Nothing is deleted."}</p>
            <form action={setSuspended.bind(null, user.id, !user.suspendedAt)}><button type="submit">{user.suspendedAt ? "Restore account" : "Suspend account"}</button></form>
            <h2>Delete this account</h2>
            <p>This removes the account and everything in it for good. Type <b>{user.email}</b> to confirm.</p>
            {wrong && <p role="alert">The email did not match, so nothing was deleted.</p>}
            <form action={deleteUser.bind(null, user.id)} className="ad-form">
              <input name="email" type="email" required autoComplete="off" aria-label="Type their email to confirm" placeholder="Their email" />
              <button type="submit" className="ad-red">Delete for good</button>
            </form>
          </section>
        </>
      )}
    </>
  )
}
