import type { Metadata } from "next"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/db"
import { Providers } from "@/components/providers"
import { NoZoom } from "@/components/no-zoom"
import { AdminDrawer } from "@/components/admin/drawer"
import { AdminNav } from "@/components/admin/nav"
import { AdminHeader } from "@/components/admin/header"
import { appViewport } from "@/lib/app-viewport"
import "../admin.css"

export const viewport = appViewport
export const metadata: Metadata = { title: "Kredo admin", robots: { index: false, follow: false } }
export const dynamic = "force-dynamic"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  const feedback = await prisma.feedback.count({ where: { doneAt: null } })
  return (
    <Providers>
      <NoZoom />
      <div className="app-shell ad">
        <AdminDrawer>
          <AdminNav feedback={feedback} />
        </AdminDrawer>
        <div className="ad-body">
          <AdminHeader />
          <main className="ad-main">{children}</main>
        </div>
      </div>
    </Providers>
  )
}
