import { NoZoom } from "@/components/no-zoom"
import { appViewport } from "@/lib/app-viewport"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { isAdminEmail } from "@/lib/admin-email"
import { prisma } from "@/lib/db"
import { OnboardingForm } from "@/components/forms/onboarding-form"

// Deliberately outside the (app) layout: no menu until setup is finished
export const viewport = appViewport

export default async function OnboardingPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  if (isAdminEmail(session.user.email)) redirect("/admin")

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) redirect("/login")
  if (user.workType) redirect("/dashboard")

  return (
    <main className="min-h-dvh px-4 py-8 sm:py-14">
      <NoZoom />
      <OnboardingForm user={user} />
    </main>
  )
}
