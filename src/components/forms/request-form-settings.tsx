"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { updateRequestForm } from "@/app/actions/settings"
import { WorkFields } from "@/components/forms/work-fields"

export function RequestFormSettings({ user }: { user: React.ComponentProps<typeof WorkFields>["defaults"] }) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle")

  // onSubmit rather than a form action, so the fields keep what was typed
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus("saving")
    try {
      await updateRequestForm(new FormData(e.currentTarget))
      setStatus("saved")
    } catch {
      setStatus("error")
    }
  }

  return (
    <form onSubmit={handleSubmit} onChange={() => setStatus("idle")} className="max-w-2xl space-y-4">
      <WorkFields defaults={user} />
      {status === "saved" && <p role="status" className="text-sm text-green-400">Request form saved</p>}
      {status === "error" && <p role="alert" className="text-sm text-red-300">Could not save. Please try again.</p>}
      <Button type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Saving..." : "Save request form"}
      </Button>
    </form>
  )
}
