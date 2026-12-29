"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { signIn } from "next-auth/react"
import { AuthShell, Field } from "@/components/auth/auth-shell"
import { resetPassword } from "@/app/actions/password-reset"

export function ResetForm({ token }: { token: string }) {
  const router = useRouter()
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const password = String(new FormData(e.currentTarget).get("password"))
    setLoading(true)
    setError("")
    const result = await resetPassword(token, password)
    if (result.error || !result.email) {
      setError(result.error ?? "Something went wrong")
      setLoading(false)
      return
    }
    await signIn("credentials", { email: result.email, password, redirect: false })
    router.push("/dashboard")
    router.refresh()
  }

  return (
    <AuthShell mode="login" title="New password">
      <form onSubmit={handleSubmit}>
        <Field id="password" name="password" type="password" label="New password" autoComplete="new-password" />
        <p className="au-hint">At least 8 characters.</p>
        {error && <p role="alert" className="au-error">{error}</p>}
        <button type="submit" disabled={loading} className="au-primary">{loading ? "Saving..." : "Save and sign in"}</button>
      </form>
      <p style={{ marginTop: 16, textAlign: "center" }}><Link href="/forgot-password" className="au-link">Send me a new link</Link></p>
    </AuthShell>
  )
}
