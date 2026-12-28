"use client"

import { useState } from "react"
import { BUDGET_MODES, FILE_MODES, WORK_TYPES, workType } from "@/lib/intake"

export const fieldClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"

export function WorkFields({
  defaults,
}: {
  defaults?: {
    workType: string | null
    services: string | null
    extraQuestion: string | null
    budgetMode: string
    budgetOptions: string | null
    fileMode: string
  }
}) {
  const [type, setType] = useState(defaults?.workType ?? "")
  const [services, setServices] = useState(defaults?.services ?? "")
  const [question, setQuestion] = useState(defaults?.extraQuestion ?? "")

  function choose(name: string) {
    setType(name)
    setServices(workType(name).services.join("\n"))
    setQuestion(workType(name).question)
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="workType" className="text-sm font-medium">What kind of work do you do?</label>
        <select id="workType" name="workType" required value={type} onChange={(e) => choose(e.target.value)} className={fieldClass}>
          <option value="" disabled>Choose one</option>
          {WORK_TYPES.map((w) => (
            <option key={w.name} value={w.name}>{w.name}</option>
          ))}
        </select>
      </div>

      {type && (
        <>
          <div className="space-y-2">
            <label htmlFor="services" className="text-sm font-medium">Services clients can choose</label>
            <textarea id="services" name="services" rows={6} value={services} onChange={(e) => setServices(e.target.value)} className={fieldClass} />
            <p className="text-xs text-muted-foreground">One per line. Add, remove or rename any of them.</p>
          </div>
          <div className="space-y-2">
            <label htmlFor="extraQuestion" className="text-sm font-medium">One extra question for your clients (optional)</label>
            <input id="extraQuestion" name="extraQuestion" maxLength={120} value={question} onChange={(e) => setQuestion(e.target.value)} className={fieldClass} placeholder="Leave empty to skip" />
          </div>
          <div className="space-y-2">
            <label htmlFor="fileMode" className="text-sm font-medium">Ask clients for documents or images?</label>
            <select id="fileMode" name="fileMode" defaultValue={defaults?.fileMode ?? "optional"} className={fieldClass}>
              {FILE_MODES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="budgetMode" className="text-sm font-medium">Ask clients for their budget?</label>
            <select id="budgetMode" name="budgetMode" defaultValue={defaults?.budgetMode ?? "required"} className={fieldClass}>
              {BUDGET_MODES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="budgetOptions" className="text-sm font-medium">Your own budget ranges (optional)</label>
            <textarea id="budgetOptions" name="budgetOptions" rows={3} defaultValue={defaults?.budgetOptions ?? ""} className={fieldClass} placeholder="One per line. Leave empty to use ranges in your currency." />
          </div>
        </>
      )}
    </div>
  )
}
