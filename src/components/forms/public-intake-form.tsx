"use client"

import { useState } from "react"
import { submitProjectRequest } from "@/app/actions/requests"
import { TIMELINES } from "@/lib/intake"
import { FilePicker } from "@/components/forms/file-picker"
import { CheckCircle } from "lucide-react"

// 16px text on phones stops iPhones from zooming in when a field is tapped
const input =
  "w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-base text-white placeholder:text-white/30 transition focus:border-[var(--brand)] focus:outline-none focus:ring-2 focus:ring-[var(--brand)]/40 sm:text-sm"

function Label({ htmlFor, children, optional }: { htmlFor: string; children: React.ReactNode; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium text-white/85">
      {children}
      {optional ? <span className="font-normal text-white/40"> (optional)</span> : <span style={{ color: "var(--brand)" }}> *</span>}
    </label>
  )
}

function Choices({ legend, name, options, required }: { legend: string; name: string; options: string[]; required?: boolean }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-white/85">
        {legend}
        {required ? <span style={{ color: "var(--brand)" }}> *</span> : <span className="font-normal text-white/40"> (optional)</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input type="radio" name={name} value={option} required={required} className="peer sr-only" />
            <span className="block rounded-full border border-white/12 bg-black/25 px-4 py-2.5 text-sm text-white/70 transition hover:border-white/30 peer-checked:border-[var(--brand)] peer-checked:bg-[var(--brand)] peer-checked:font-medium peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-white/70">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5 border-b border-white/10 pb-8">
      <h2 className="font-heading text-lg font-semibold text-white">{title}</h2>
      {children}
    </section>
  )
}

export function PublicIntakeForm({
  slug,
  brandName,
  services,
  hint,
  extraQuestion,
  budgetMode,
  budgets,
  fileMode,
  fileHint,
}: {
  slug: string
  brandName: string
  services: string[]
  hint: string
  extraQuestion: string | null
  budgetMode: string
  budgets: string[]
  fileMode: string
  fileHint: string
}) {
  const [files, setFiles] = useState<File[]>([])
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    if (fileMode === "required" && !files.length) {
      setError("Please add at least one document or image.")
      return
    }
    setLoading(true)

    try {
      const formData = new FormData(e.currentTarget)
      files.forEach((file) => formData.append("files", file))
      const result = await submitProjectRequest(slug, formData)
      if (result.success) {
        setSentTo(String(formData.get("clientEmail") || ""))
        window.scrollTo({ top: 0, behavior: "smooth" })
      } else {
        setError(result.error ?? "Something went wrong. Please try again.")
      }
    } catch (err) {
      console.error("[INTAKE FORM]", err)
      setError("Something went wrong. Please check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }

  if (sentTo !== null) {
    return (
      <div role="status" className="flex flex-col items-center py-16 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--brand)]/15">
          <CheckCircle className="h-8 w-8" style={{ color: "var(--brand)" }} />
        </div>
        <h2 className="font-heading text-2xl font-semibold text-white">Request sent</h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">
          {brandName} has your project details and will reply to <span className="break-all text-white">{sentTo}</span>.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Section title="Your project">
        <Choices legend="What do you need?" name="projectType" options={services} required />
        <div>
          <Label htmlFor="description">Tell us about it</Label>
          <textarea id="description" name="description" required rows={5} maxLength={4000} className={input}
            placeholder={hint} />
        </div>
        {extraQuestion && (
          <div>
            <Label htmlFor="extraAnswer" optional>{extraQuestion}</Label>
            <input id="extraAnswer" name="extraAnswer" maxLength={500} className={input} />
          </div>
        )}
        <div>
          <Label htmlFor="projectName" optional>Project name</Label>
          <input id="projectName" name="projectName" maxLength={200} className={input} placeholder="Give it a short name" />
        </div>
        <div>
          <Label htmlFor="features" optional>Anything it must include?</Label>
          <textarea id="features" name="features" rows={3} maxLength={4000} className={input}
            placeholder="Details, quantities, sizes or formats that matter to you" />
        </div>
        <div>
          <Label htmlFor="referenceUrls" optional>Examples you like</Label>
          <textarea id="referenceUrls" name="referenceUrls" rows={2} maxLength={2000} className={input}
            placeholder="Paste links, one per line" />
        </div>
        {fileMode !== "off" && (
          <div>
            <Label htmlFor="files" optional={fileMode !== "required"}>{fileHint}</Label>
            <FilePicker files={files} onChange={setFiles} />
          </div>
        )}
      </Section>

      <Section title={budgetMode === "off" ? "Timing" : "Budget and timing"}>
        {budgetMode !== "off" && <Choices legend="Your budget" name="budget" options={budgets} required={budgetMode === "required"} />}
        <Choices legend="When do you need it?" name="timeline" options={TIMELINES} />
      </Section>

      <Section title="How to reach you">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="clientName">Your name</Label>
            <input id="clientName" name="clientName" required autoComplete="name" className={input} placeholder="Full name" />
          </div>
          <div>
            <Label htmlFor="clientEmail">Email</Label>
            <input id="clientEmail" name="clientEmail" type="email" required autoComplete="email" className={input} placeholder="you@example.com" />
          </div>
          <div>
            <Label htmlFor="clientPhone" optional>Phone or WhatsApp</Label>
            <input id="clientPhone" name="clientPhone" type="tel" autoComplete="tel" className={input} placeholder="Include country code" />
          </div>
          <div>
            <Label htmlFor="company" optional>Company</Label>
            <input id="company" name="company" autoComplete="organization" className={input} placeholder="Business name" />
          </div>
        </div>
      </Section>

      {/* Spam trap, hidden from people */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}

      <div>
        <button type="submit" disabled={loading}
          className="inline-flex h-13 w-full items-center justify-center rounded-xl px-6 py-3.5 text-base font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
          style={{ backgroundColor: "var(--brand)" }}>
          {loading ? "Sending..." : "Send request"}
        </button>
        <p className="mt-3 text-center text-xs text-white/40">Your details are only shared with {brandName}.</p>
      </div>
    </form>
  )
}
