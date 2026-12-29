import { requireAdmin } from "@/lib/admin"
import Link from "next/link"
import { recentActivity } from "@/lib/admin-data"
import { Feed, Title } from "@/components/admin/parts"
import { Live } from "@/components/admin/live"

const TYPES = ["all", "signup", "login", "client", "invoice", "payment", "proposal", "request", "project", "feedback", "admin"]

export default async function AdminActivity(props: { searchParams: Promise<{ type?: string }> }) {
  await requireAdmin()
  const type = (await props.searchParams).type ?? "all"
  const rows = await recentActivity(200, type === "all" ? {} : { type })
  return (
    <>
      <Title title="Activity" sub="The latest 200 actions."><Live /></Title>
      <nav aria-label="Filter" className="ad-chips">
        {TYPES.map((t) => <Link key={t} href={t === "all" ? "/admin/activity" : `/admin/activity?type=${t}`} aria-current={t === type ? "page" : undefined}>{t}</Link>)}
      </nav>
      <section className="ad-card"><Feed rows={rows} /></section>
    </>
  )
}
