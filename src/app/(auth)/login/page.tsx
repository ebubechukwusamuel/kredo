"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { LogIn } from "lucide-react"
import { AuthShell, Field } from "@/components/auth/auth-shell"

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    })

    if (result?.error) {
      setError("That email and password do not match. Try again or reset your password.")
      setLoading(false)
      return
    }

    router.push("/dashboard")
    router.refresh()
  }

  return (
    <AuthShell mode="login" title="Sign in">
      <form onSubmit={handleSubmit}>
        <Field id="email" name="email" type="email" label="Email" autoComplete="email" />
        <Field id="password" name="password" type="password" label="Password" autoComplete="current-password" />
        <Link href="/forgot-password" className="au-link">Forgot password?</Link>
        {error && <p role="alert" className="au-error">{error}</p>}
        <button type="submit" disabled={loading} className="au-primary">
          <LogIn className="h-4 w-4" />
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </AuthShell>
  )
}
