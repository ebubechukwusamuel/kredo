import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { Providers } from "@/components/providers"
import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"
import { BottomBar } from "@/components/layout/bottom-bar"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user) {
    redirect("/login")
  }

  const account = await prisma.user.findUnique({ where: { id: session.user.id }, select: { workType: true } })
  if (account && !account.workType) {
    redirect("/onboarding")
  }

  const pendingRequests = await prisma.projectRequest.count({ where: { userId: session.user.id, status: "PENDING" } })

  const pendingPayments = await prisma.payment.count({ where: { status: "PENDING", invoice: { userId: session.user.id } } })

  return (
    <Providers>
      <div className="app-shell flex h-dvh overflow-hidden">
        <div className="no-print hidden shrink-0 py-2.5 pl-2.5 md:block sm:py-4 sm:pl-4">
          <Sidebar />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="no-print">
            <Header alerts={pendingRequests + pendingPayments} />
          </div>
          <main className="flex-1 overflow-auto">
            <div className="animate-fade-in px-4 pb-32 pt-4 sm:px-5 md:pb-8 md:pl-2">{children}</div>
          </main>
        </div>
        <BottomBar pendingRequests={pendingRequests} pendingPayments={pendingPayments} />
      </div>
    </Providers>
  )
}
