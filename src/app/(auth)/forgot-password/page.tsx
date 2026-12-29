"use client"

import { useState } from "react"
import Link from "next/link"
import { AuthShell, Field } from "@/components/auth/auth-shell"
import { requestReset } from "@/app/actions/password-reset"

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get("email"))
    setLoading(true)
    setError("")
    try {
      await requestReset(email)
      setSentTo(email)
    } catch {
      setError("That did not send. Please try again.")
    }
    setLoading(false)
  }

  return (
    <AuthShell mode="login" title="Reset password">
      {sentTo ? (
        <p role="status" className="au-done">If {sentTo} has a Kredo account, a reset link is on its way. Check your spam folder too.</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <Field id="email" name="email" type="email" label="Email" autoComplete="email" />
          {error && <p role="alert" className="au-error">{error}</p>}
          <button type="submit" disabled={loading} className="au-primary">{loading ? "Sending..." : "Email me a reset link"}</button>
        </form>
      )}
      <p style={{ marginTop: 16, textAlign: "center" }}><Link href="/login" className="au-link">Back to sign in</Link></p>
    </AuthShell>
  )
}
