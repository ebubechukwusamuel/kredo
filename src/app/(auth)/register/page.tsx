"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { AuthShell, Field } from "@/components/auth/auth-shell"

export default function RegisterPage() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const name = formData.get("name") as string
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    if (password.length < 8) {
      setError("Use at least 8 characters for your password")
      setLoading(false)
      return
    }

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    })

    if (!res.ok) {
      const data = await res.json()
      setError(data.error || "Something went wrong")
      setLoading(false)
      return
    }

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    })

    if (result?.error) {
      setError("Account created. Please sign in.")
      setLoading(false)
      return
    }

    router.push("/onboarding")
    router.refresh()
  }

  return (
    <AuthShell mode="register" title="Create account">
      <form onSubmit={handleSubmit}>
        <Field id="name" name="name" type="text" label="Full name" autoComplete="name" />
        <Field
          id="email"
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          ref={(el) => {
            // carried over from the box in the home page footer
            const given = el && new URLSearchParams(window.location.search).get("email")
            if (el && given && !el.value) el.value = given
          }}
        />
        <Field id="password" name="password" type="password" label="Password" autoComplete="new-password" />
        <p className="au-hint">At least 8 characters. Tap the eye to check what you typed.</p>
        <p className="au-hint">Kredo's admin can see your account activity and what you create here, to run and support the service.</p>
        {error && <p role="alert" className="au-error">{error}</p>}
        <button type="submit" disabled={loading} className="au-primary">
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
    </AuthShell>
  )
}
