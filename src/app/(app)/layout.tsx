import { NoZoom } from "@/components/no-zoom"
import { appViewport } from "@/lib/app-viewport"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { Providers } from "@/components/providers"
import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"
import { BottomBar } from "@/components/layout/bottom-bar"
import { DeadlineToasts } from "@/components/deadline-toasts"
import { InstallPrompt } from "@/components/install-prompt"
import { daysLeft, leftLabel } from "@/lib/countdown"
import { Announcements } from "@/components/announcements"
import { isAdminEmail } from "@/lib/admin"
import { shouldAskRating } from "@/lib/rating"
import { Tour } from "@/components/tour"
import { RatingCard } from "@/components/rating-card"

export const viewport = appViewport

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user) {
    redirect("/login")
  }

  const account = await prisma.user.findUnique({ where: { id: session.user.id }, select: { workType: true, tourSeenAt: true } })
  if (account && !account.workType) {
    redirect("/onboarding")
  }

  const pendingRequests = await prisma.projectRequest.count({ where: { userId: session.user.id, status: "PENDING" } })

  const pendingPayments = await prisma.payment.count({ where: { status: "PENDING", invoice: { userId: session.user.id } } })

  const running = await prisma.project.findMany({
    where: { userId: session.user.id, status: "ACTIVE", deadline: { not: null } },
    orderBy: { deadline: "asc" },
    take: 2,
    select: { id: true, name: true, deadline: true },
  })
  const messages = await prisma.message.findMany({
    where: { OR: [{ userId: null }, { userId: session.user.id }], reads: { none: { userId: session.user.id } } },
    orderBy: { createdAt: "desc" },
    take: 3,
    select: { id: true, title: true, body: true },
  })
  // The admin does not rate their own app
  const newHere = !account?.tourSeenAt
  const askRating = !newHere && !isAdminEmail(session.user.email) && (await shouldAskRating(session.user.id))

  const reminders = running.map((p) => {
    const left = daysLeft(p.deadline!)
    return { id: p.id, name: p.name, label: leftLabel(left), urgent: left <= 3 }
  })

  return (
    <Providers>
      <NoZoom />
      <div className="app-shell flex h-dvh overflow-hidden">
        <div className="no-print hidden shrink-0 py-2.5 pl-2.5 md:block sm:py-4 sm:pl-4">
          <Sidebar />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="no-print">
            <Header alerts={pendingRequests + pendingPayments} admin={isAdminEmail(session.user.email)} />
          </div>
          <main className="flex-1 overflow-auto">
            <div className="animate-fade-in px-4 pb-32 pt-4 sm:px-5 md:pb-8 md:pl-2">
              <Announcements messages={messages} />
              {children}
            </div>
          </main>
        </div>
        <BottomBar pendingRequests={pendingRequests} pendingPayments={pendingPayments} />
        <Tour autoStart={newHere} name={session.user.name?.split(" ")[0] ?? ""} />
        <DeadlineToasts reminders={reminders} />
        {askRating ? <RatingCard /> : <InstallPrompt />}
      </div>
    </Providers>
  )
}
