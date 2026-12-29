import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { clearErrors } from "@/app/actions/admin"
import { Title, when } from "@/components/admin/parts"

export default async function AdminHealth() {
  await requireAdmin()
  const errors = await prisma.appError.findMany({ orderBy: { createdAt: "desc" }, take: 100 })
  const checks: [string, boolean][] = [
    ["Database", true],
    ["Email sending", !!(process.env.SMTP_USER && process.env.SMTP_PASS) || !!process.env.RESEND_API_KEY],
    ["Phone notifications", !!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)],
    ["Daily reminders", !!process.env.CRON_SECRET],
  ]
  return (
    <>
      <Title title="Health" sub="Whether the parts of Kredo are set up, and what has failed." />
      <section className="ad-card">
        <ul className="ad-list">
          {checks.map(([name, ok]) => <li key={name}><div><strong>{name}</strong></div><em data-type={ok ? "CONFIRMED" : "error"}>{ok ? "set up" : "not set up"}</em></li>)}
        </ul>
      </section>
      <section className="ad-card">
        <h2>Errors</h2>
        {!errors.length && <p className="ad-empty">No errors recorded.</p>}
        <ul className="ad-list">
          {errors.map((e) => <li key={e.id}><div><strong>{e.kind}</strong><p className="ad-text">{e.message}</p><span>{when(e.createdAt)}</span></div></li>)}
        </ul>
        {!!errors.length && <form action={clearErrors}><button type="submit" className="ad-btn">Clear this list</button></form>}
      </section>
    </>
  )
}
