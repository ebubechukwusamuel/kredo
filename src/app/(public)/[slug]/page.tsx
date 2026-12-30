import type { Metadata } from "next"
import { KredoMark, KredoWordmark } from "@/components/kredo-logo"
import { notFound, redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { toSlug } from "@/lib/slug"
import { budgetRanges, toLines, workType } from "@/lib/intake"
import { PublicIntakeForm } from "@/components/forms/public-intake-form"

const STEPS = [
  ["Tell us about the work", "It takes about two minutes."],
  ["Get a reply by email", "With any questions about your project."],
  ["Receive your proposal", "Scope and price, before any work starts."],
]

// A freelancer's own link previews with their business name
export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params
  const user = await prisma.user.findUnique({ where: { slug }, select: { name: true, brandName: true, suspendedAt: true } })
  if (!user || user.suspendedAt) return {}
  const title = `Start a project with ${user.brandName || user.name || "us"}`
  const description = "Tell us about your project. It takes about two minutes."
  const images = [{ url: "/og-project.jpg", width: 1200, height: 630, alt: "Tell us about your project" }]
  return { title, description, openGraph: { title, description, images, type: "website" }, twitter: { card: "summary_large_image", title, description, images } }
}

export default async function PublicPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params
  const user = await prisma.user.findUnique({ where: { slug } })
  if (!user) {
    // Forgive capitals and stray spaces picked up while copying or typing a link
    const cleaned = toSlug(decodeURIComponent(slug))
    if (cleaned && cleaned !== slug) redirect(`/${cleaned}`)
    notFound()
  }

  if (user.suspendedAt) notFound()

  const brandColor = user.brandColor || "#2F5BFF"
  const name = user.brandName || user.name || "Kredo"
  const work = workType(user.workType)
  const own = toLines(user.budgetOptions)
  const budgets = own.length ? [...own, "Not sure yet"] : budgetRanges(user.currency)

  return (
    <div className="relative isolate min-h-screen" style={{ "--brand": brandColor } as React.CSSProperties}>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-background"
        style={{
          backgroundImage:
            "radial-gradient(48rem 34rem at 8% -8%, color-mix(in srgb, var(--brand) 26%, transparent), transparent 70%), radial-gradient(40rem 30rem at 108% 104%, color-mix(in srgb, var(--brand) 14%, transparent), transparent 70%)",
        }}
      />

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:py-14">
        <aside className="lg:sticky lg:top-14 lg:self-start">
          <div className="flex items-center gap-3">
            {user.logoUrl ? (
              <img src={user.logoUrl} alt={name} className="h-10 max-w-40 object-contain" />
            ) : (
              <>
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-lg font-bold text-white"
                  style={{ backgroundColor: brandColor }}
                >
                  {name.charAt(0).toUpperCase()}
                </span>
                <span>
                  <span className="block font-heading text-base font-bold text-white">{name}</span>
                  {user.title && <span className="block text-sm text-white/55">{user.title}</span>}
                </span>
              </>
            )}
          </div>

          <h1 className="mt-8 font-heading text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:mt-12 lg:text-5xl">
            Let&apos;s talk about your project
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/65">
            Share what you need and {name} will get back to you with a proposal.
          </p>

          <ol className="mt-10 hidden space-y-6 lg:block">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-sm font-semibold text-white">
                  {i + 1}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-white">{title}</span>
                  <span className="block text-sm text-white/55">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </aside>

        <main>
          <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8">
            <PublicIntakeForm slug={user.slug ?? slug} brandName={name} services={toLines(user.services).length ? toLines(user.services) : work.services}
              hint={work.hint}
              extraQuestion={user.extraQuestion}
              budgetMode={user.budgetMode}
              budgets={budgets}
              fileMode={user.fileMode}
              fileHint={work.files} />
          </div>
          <p className="mt-6 flex items-center justify-center gap-1.5 text-sm text-white/40">
          <span>Powered by</span>
          <KredoMark className="h-3.5 w-auto" />
          <KredoWordmark className="h-2.5 w-auto" />
        </p>
        </main>
      </div>
    </div>
  )
}
