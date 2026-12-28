import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { Timer } from "@/components/forms/timer"
import { TimeEntryList } from "@/components/forms/time-entry-list"
import { Clock, TrendingUp, DollarSign, Activity } from "lucide-react"

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export default async function TimePage() {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const projects = await prisma.project.findMany({
    where: { userId: session.user.id },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  })

  const entries = await prisma.timeEntry.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "desc" },
  })

  const activeTimers = entries.filter((e) => !e.endedAt)

  const completedEntries = entries.filter((e) => e.endedAt)
  const totalSeconds = completedEntries.reduce((sum, e) => sum + e.duration, 0)
  const billableSeconds = completedEntries
    .filter((e) => e.billable)
    .reduce((sum, e) => sum + e.duration, 0)

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todaySeconds = completedEntries
    .filter((e) => new Date(e.date) >= todayStart)
    .reduce((sum, e) => sum + e.duration, 0)

  const grouped = entries.reduce(
    (acc, entry) => {
      const key = entry.date.toISOString().split("T")[0]
      if (!acc[key]) acc[key] = []
      acc[key].push(entry)
      return acc
    },
    {} as Record<string, typeof entries>,
  )

  const sortedDays = Object.keys(grouped).sort((a, b) => b.localeCompare(a))

  return (
    <div className="page-shell page-stack max-w-6xl">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-[5%] left-[20%] h-[320px] w-[320px] rounded-full bg-blue-600/8 blur-[100px]" />
        <div className="absolute top-[40%] right-[5%] h-[200px] w-[200px] rounded-full bg-blue-500/5 blur-[80px]" />
      </div>

      {/* Page Header */}
      <div className="page-header">
        <div>
          <div className="page-kicker">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/20">
              <Clock className="h-3.5 w-3.5 text-blue-400" />
            </div>
            Tracker
          </div>
          <div className="flex items-center gap-3">
            <h1 className="page-title mt-3">Time Tracking</h1>
            {activeTimers.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 px-2.5 py-1 text-xs font-bold text-blue-400">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-ping" />
                {activeTimers.length} active
              </span>
            )}
          </div>
          <p className="page-description">
            Track billable hours with the live timer or log time manually.
          </p>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-blue-500/15 bg-blue-500/5 px-5 py-4">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="h-4 w-4 text-blue-400" />
            <p className="text-xs font-semibold text-blue-400/70 uppercase tracking-wider">Today</p>
          </div>
          <p className="text-2xl font-bold text-blue-400 font-mono">
            {todaySeconds > 0 ? formatDuration(todaySeconds) : "0m"}
          </p>
        </div>
        <div className="rounded-2xl border border-blue-500/15 bg-blue-500/5 px-5 py-4">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="h-4 w-4 text-blue-400" />
            <p className="text-xs font-semibold text-blue-400/70 uppercase tracking-wider">Billable</p>
          </div>
          <p className="text-2xl font-bold text-blue-400 font-mono">
            {billableSeconds > 0 ? formatDuration(billableSeconds) : "0m"}
          </p>
        </div>
        <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-5 py-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="h-4 w-4 text-white/40" />
            <p className="text-xs font-semibold text-white/30 uppercase tracking-wider">All Time</p>
          </div>
          <p className="text-2xl font-bold text-white font-mono">
            {totalSeconds > 0 ? formatDuration(totalSeconds) : "0m"}
          </p>
        </div>
      </div>

      {/* Timer Widget */}
        <div className="app-panel overflow-hidden rounded-2xl">
        <div className="flex items-center gap-3 border-b border-white/[0.06] px-6 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/20">
            <Clock className="h-4 w-4 text-blue-400" />
          </div>
          <div>
            <h2 className="font-heading text-sm font-semibold text-white">Live Timer</h2>
            <p className="text-xs text-white/40">Start a session for any project</p>
          </div>
        </div>
        <div className="p-6">
          <Timer activeTimers={activeTimers} projects={projects} />
        </div>
      </div>

      {/* Time Entry Log */}
      <div className="space-y-4">
        <h2 className="font-heading text-lg font-semibold text-white">Time Log</h2>
        <TimeEntryList
          grouped={grouped}
          sortedDays={sortedDays}
          totalSeconds={totalSeconds}
        />
      </div>
    </div>
  )
}
