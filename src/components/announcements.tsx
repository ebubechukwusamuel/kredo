import { X } from "lucide-react"
import { dismissMessage } from "@/app/actions/feedback"

/** Notes from the Kredo admin, shown until the person closes them. */
export function Announcements({ messages }: { messages: { id: string; title: string; body: string }[] }) {
  return messages.map((m) => (
    <section key={m.id} aria-label="Message from Kredo" className="no-print mb-3 flex items-start gap-3 rounded-2xl border border-[#2F5BFF]/50 bg-[#2F5BFF]/15 p-4">
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-bold text-white">{m.title}</h2>
        <p className="mt-1 whitespace-pre-line break-words text-sm text-white/75">{m.body}</p>
      </div>
      <form action={dismissMessage.bind(null, m.id)}>
        <button type="submit" aria-label="Close message" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white">
          <X className="h-4 w-4" />
        </button>
      </form>
    </section>
  ))
}
