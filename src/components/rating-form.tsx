"use client"

import { useState } from "react"
import { Star } from "lucide-react"
import { saveRating } from "@/app/actions/feedback"

export type MyRating = { stars: number; comment: string | null; wish: string | null; mayShow: boolean }

const box = "mt-1.5 w-full rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-base text-white outline-none focus:border-[#2F5BFF]"

export function RatingForm({ mine, onDone }: { mine?: MyRating | null; onDone?: () => void }) {
  const [stars, setStars] = useState(mine?.stars ?? 0)
  const [state, setState] = useState<"" | "saving" | "saved" | "failed">("")

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setState("saving")
    const saved = await saveRating(form).catch(() => false)
    setState(saved ? "saved" : "failed")
    if (saved && onDone) setTimeout(onDone, 1800)
  }

  if (state === "saved") return <p role="status" className="rounded-2xl bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-300">Thank you. Your rating was sent.</p>
  return (
    <form onSubmit={submit}>
      <input type="hidden" name="stars" value={stars} />
      <div role="group" aria-label="Your rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${n} out of 5`} aria-pressed={stars === n} onClick={() => setStars(n)} className="flex h-11 w-11 items-center justify-center rounded-full">
            <Star className={`h-8 w-8 ${n <= stars ? "fill-[#FFB800] text-[#FFB800]" : "text-white/30"}`} />
          </button>
        ))}
      </div>
      {stars > 0 && (
        <div className="mt-3 space-y-3 text-sm font-semibold text-white/70">
          <label className="block">A short comment<textarea name="comment" rows={2} maxLength={500} defaultValue={mine?.comment ?? ""} className={box} /></label>
          <label className="block">What should we add next?<input name="wish" maxLength={500} defaultValue={mine?.wish ?? ""} className={box} /></label>
          <label className="block">Anything broken?<input name="problem" maxLength={500} className={box} /></label>
          <label className="flex items-start gap-2.5 text-xs font-medium leading-5"><input type="checkbox" name="mayShow" defaultChecked={mine?.mayShow} className="mt-1 h-4 w-4 shrink-0" />You may show my comment, stars and name on Kredo&apos;s home page.</label>
          {state === "failed" && <p role="alert" className="text-red-400">That did not send. Please try again.</p>}
          <button type="submit" disabled={state === "saving"} className="h-12 w-full rounded-full bg-[#2F5BFF] text-sm font-semibold text-white">{state === "saving" ? "Sending..." : "Send rating"}</button>
        </div>
      )}
    </form>
  )
}
