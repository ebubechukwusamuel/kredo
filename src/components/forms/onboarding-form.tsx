"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { KredoLogo } from "@/components/kredo-logo"
import { completeOnboarding } from "@/app/actions/onboarding"
import { fieldClass, WorkFields } from "@/components/forms/work-fields"
import { toSlug } from "@/lib/slug"

const STEPS = [
  ["About you", "This appears on your proposals and invoices."],
  ["Your work", "This builds the form your clients fill in."],
  ["Your link", "Share it so clients can send you requests."],
]

type User = {
  name: string | null
  company: string | null
  title: string | null
  currency: string
  rate: number | null
  slug: string | null
  workType: string | null
  services: string | null
  extraQuestion: string | null
  budgetMode: string
  budgetOptions: string | null
  fileMode: string
}

export function OnboardingForm({ user }: { user: User }) {
  const [step, setStep] = useState(0)
  const [company, setCompany] = useState(user.company ?? "")
  const [slug, setSlug] = useState(user.slug ?? "")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const panels = useRef<(HTMLDivElement | null)[]>([])
  const router = useRouter()

  function stepIsValid() {
    const fields = panels.current[step]?.querySelectorAll<HTMLInputElement>("input, select, textarea") ?? []
    return [...fields].every((f) => f.reportValidity())
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!stepIsValid()) return
    if (step < STEPS.length - 1) {
      // Suggest a link name from the business name
      if (step === 1 && !slug) setSlug(toSlug(company || user.name || ""))
      setStep(step + 1)
      window.scrollTo(0, 0)
      return
    }
    setPending(true)
    setError(null)
    try {
      const result = await completeOnboarding(new FormData(e.currentTarget))
      if (result?.error) setError(result.error)
      else router.push("/dashboard")
    } catch {
      setError("Something went wrong. Please try again.")
    }
    setPending(false)
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-8 flex justify-center">
        <KredoLogo />
      </div>
      <div className="mb-6 flex gap-2" aria-hidden="true">
        {STEPS.map(([title], i) => (
          <span key={title} className={`h-1.5 flex-1 rounded-full ${i <= step ? "brand-gradient" : "bg-white/10"}`} />
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate className="app-surface rounded-2xl p-5 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/40">
          Step {step + 1} of {STEPS.length}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">{STEPS[step][0]}</h1>
        <p className="mb-6 mt-1 text-sm text-white/55">{STEPS[step][1]}</p>

        <div ref={(el) => { panels.current[0] = el }} hidden={step !== 0} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="company" className="text-sm font-medium">Business, organisation or your own name</label>
            <input id="company" name="company" required value={company} onChange={(e) => setCompany(e.target.value)} className={fieldClass} placeholder="e.g. Mazion Studio" />
          </div>
          <div className="space-y-2">
            <label htmlFor="title" className="text-sm font-medium">What you call yourself (optional)</label>
            <input id="title" name="title" defaultValue={user.title ?? ""} className={fieldClass} placeholder="e.g. Photographer, Developer, Creative agency" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="currency" className="text-sm font-medium">Currency</label>
              <select id="currency" name="currency" defaultValue={user.currency} className={fieldClass}>
                <option value="NGN">NGN · Nigerian Naira</option>
                <option value="USD">USD · US Dollar</option>
                <option value="EUR">EUR · Euro</option>
                <option value="GBP">GBP · British Pound</option>
                <option value="CAD">CAD · Canadian Dollar</option>
                <option value="AUD">AUD · Australian Dollar</option>
              </select>
            </div>
            <div className="space-y-2">
              <label htmlFor="rate" className="text-sm font-medium">Hourly rate (optional)</label>
              <input id="rate" name="rate" type="number" step="0.01" min="0" defaultValue={user.rate ?? ""} className={fieldClass} placeholder="0.00" />
            </div>
          </div>
        </div>

        <div ref={(el) => { panels.current[1] = el }} hidden={step !== 1}>
          <WorkFields defaults={user} />
        </div>

        <div ref={(el) => { panels.current[2] = el }} hidden={step !== 2} className="space-y-2">
          <label htmlFor="slug" className="text-sm font-medium">Your link name</label>
          <input id="slug" name="slug" required={step === 2} value={slug} onChange={(e) => setSlug(e.target.value)} className={fieldClass} />
          <p className="break-all text-xs text-muted-foreground">kredo-gray.vercel.app/{toSlug(slug) || "your-name"}</p>
        </div>

        {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}

        <div className="mt-8 flex gap-3">
          {step > 0 && (
            <Button type="button" variant="outline" size="lg" onClick={() => setStep(step - 1)}>Back</Button>
          )}
          <Button type="submit" size="lg" className="flex-1" disabled={pending}>
            {step < STEPS.length - 1 ? "Continue" : pending ? "Setting up..." : "Finish setup"}
          </Button>
        </div>
      </form>
    </div>
  )
}
