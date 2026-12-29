import { sendFeedback } from "@/app/actions/feedback"

export default async function FeedbackPage(props: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await props.searchParams
  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-white">Send feedback</h1>
      <p className="mt-1 text-sm text-white/55">Tell us what is hard to use, what is broken or what you wish Kredo did.</p>
      {sent && <p role="status" className="mt-4 rounded-2xl bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-300">Thank you. Your feedback was sent.</p>}
      <form action={sendFeedback} className="mt-5">
        <label htmlFor="message" className="sr-only">Your feedback</label>
        <textarea id="message" name="message" required maxLength={2000} rows={6} placeholder="Write here" className="w-full rounded-2xl border border-white/10 bg-white/[0.05] p-4 text-base text-white outline-none focus:border-[#2F5BFF]" />
        <button type="submit" className="mt-3 h-12 w-full rounded-full bg-[#2F5BFF] px-6 text-sm font-semibold text-white sm:w-auto">Send feedback</button>
      </form>
    </div>
  )
}
