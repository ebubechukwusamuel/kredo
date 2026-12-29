import { sendFeedback } from "@/app/actions/feedback"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { RatingForm } from "@/components/rating-form"

const card = "flex flex-col rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7"

export default async function FeedbackPage(props: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await props.searchParams
  const session = await auth()
  const mine = session?.user?.id ? await prisma.rating.findUnique({ where: { userId: session.user.id } }) : null
  return (
    <div className="mx-auto w-full max-w-5xl lg:pt-4">
      <h1 className="text-2xl font-bold text-white lg:text-3xl">Feedback</h1>
      <p className="mt-1 text-sm text-white/55">Rate Kredo, or tell us what is hard to use, broken or missing.</p>
      {sent && <p role="status" className="mt-4 rounded-2xl bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-300">Thank you. Your message was sent.</p>}
      <div className="mt-5 grid gap-4 lg:grid-cols-2 lg:gap-6">
        <section className={card}>
          <h2 className="text-lg font-bold text-white">{mine ? "Your rating" : "Rate Kredo"}</h2>
          <p className="mb-3 mt-1 text-sm text-white/55">{mine ? "You can change it any time." : "Tap a star to start."}</p>
          <RatingForm mine={mine} />
        </section>
        <section className={card}>
          <h2 className="text-lg font-bold text-white">Write to us</h2>
          <p className="mb-3 mt-1 text-sm text-white/55">Your message goes straight to the Kredo team.</p>
          <form action={sendFeedback} className="flex flex-1 flex-col">
            <label htmlFor="message" className="sr-only">Your message</label>
            <textarea id="message" name="message" required maxLength={2000} rows={6} placeholder="Write here" className="w-full flex-1 rounded-2xl border border-white/10 bg-white/[0.05] p-4 text-base text-white outline-none focus:border-[#2F5BFF]" />
            <button type="submit" className="mt-3 h-12 w-full rounded-full bg-[#2F5BFF] px-6 text-sm font-semibold text-white">Send message</button>
          </form>
        </section>
      </div>
    </div>
  )
}
