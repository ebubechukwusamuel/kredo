"use client"

import { useActionState, useState } from "react"
import { Eye, EyeOff, ShieldCheck } from "lucide-react"
import { adminLogin } from "@/app/actions/admin-login"
import { KredoMark, KredoWordmark } from "@/components/kredo-logo"

export function AdminLoginForm() {
  const [error, action, busy] = useActionState(adminLogin, "")
  const [shown, setShown] = useState(false)
  // Kept here so a wrong password does not wipe the email
  const [email, setEmail] = useState("")

  return (
    <div className="al-card">
      <div className="al-side">
        <div className="al-logo"><KredoMark className="h-9 w-auto" /><KredoWordmark className="h-[18px] w-auto" /></div>
        <ShieldCheck className="al-shield" aria-hidden="true" />
        <p>The control room.<br />For the owner of Kredo only.</p>
      </div>
      <form action={action} className="al-form">
        <h1>Admin sign in</h1>
        <label htmlFor="email">Admin email</label>
        <input id="email" name="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="password">Password</label>
        <div className="al-pass">
          <input id="password" name="password" type={shown ? "text" : "password"} required autoComplete="current-password" />
          <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)}>{shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
        </div>
        {error && <p role="alert" className="al-error">{error}</p>}
        <button type="submit" disabled={busy} className="al-go">{busy ? "Checking..." : "Open the dashboard"}</button>
        <a href="/forgot-password">Forgot password?</a>
      </form>
    </div>
  )
}
