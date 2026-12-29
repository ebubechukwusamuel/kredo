import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { isAdminEmail } from "@/lib/admin-email"
import { AdminLoginForm } from "@/components/admin/login-form"
import { NoZoom } from "@/components/no-zoom"
import { appViewport } from "@/lib/app-viewport"
import "./login.css"

export const viewport = appViewport
export const metadata: Metadata = { title: "Kredo admin sign in", robots: { index: false, follow: false } }

export default async function AdminLoginPage() {
  const session = await auth()
  if (session?.user?.id && isAdminEmail(session.user.email)) redirect("/admin")
  return (
    <main className="al">
      <NoZoom />
      <AdminLoginForm />
    </main>
  )
}
