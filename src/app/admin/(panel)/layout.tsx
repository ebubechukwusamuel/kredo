import { NoZoom } from "@/components/no-zoom"
import { appViewport } from "@/lib/app-viewport"
import type { Metadata } from "next"
import Link from "next/link"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { KredoMark } from "@/components/kredo-logo"
import { AdminDrawer } from "@/components/admin/drawer"
import { AdminNav } from "@/components/admin/nav"
import "../admin.css"
import { AdminSignOut } from "@/components/admin/sign-out"

export const metadata: Metadata = { title: "Kredo admin", robots: { index: false, follow: false } }
export const dynamic = "force-dynamic"

export const viewport = appViewport

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin()
  const feedback = await prisma.feedback.count({ where: { doneAt: null } })
  return (
    <div className="ad">
      <NoZoom />
      <AdminDrawer>
        <div className="ad-brand"><KredoMark className="h-7 w-auto" /> Admin</div>
        <AdminNav feedback={feedback} />
        <Link href="/dashboard" className="ad-back">Back to my Kredo</Link>
        <p className="ad-me">{admin.email}</p>
        <AdminSignOut />
      </AdminDrawer>
      <main className="ad-main">{children}</main>
    </div>
  )
}
