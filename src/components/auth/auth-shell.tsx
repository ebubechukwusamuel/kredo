"use client"

import { useState, type InputHTMLAttributes } from "react"
import Link from "next/link"
import { Eye, EyeOff, UserPlus, LogIn, Check, Home, Receipt, Users } from "lucide-react"
import { KredoLogo, KredoMark } from "@/components/kredo-logo"
import "./auth.css"

/** An illustration of Kredo on a phone, drawn in code */
function PhoneArt() {
  return (
    <div className="au-art" aria-hidden>
      <div className="au-rings"><i /><i /></div>
      <div className="au-phone">
        <div className="au-screen">
          <span className="au-notch" />
          <div className="au-card">
            <small>Money in this month</small>
            <b>₦897,000</b>
            <div className="au-bars">{[34, 52, 40, 74, 58, 92, 66].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
          </div>
          <div className="au-row"><span><b>Website design</b><small>Deposit confirmed</small></span><em>₦150,000</em></div>
          <div className="au-row"><span><b>Brand kit</b><small>Waiting for client</small></span><em>₦80,000</em></div>
          <div className="au-nav"><span><Home /></span><span><Receipt /></span><KredoMark className="h-6 w-6" /><span><Users /></span></div>
        </div>
      </div>
      <div className="au-chip"><span><Check /></span><p><b>Payment confirmed</b><small>Receipt sent to your client</small></p></div>
    </div>
  )
}

export function AuthShell({ mode, title, children }: { mode: "login" | "register"; title: string; children: React.ReactNode }) {
  const other = mode === "login" ? { href: "/register", label: "Sign up", Icon: UserPlus } : { href: "/login", label: "Sign in", Icon: LogIn }
  return (
    <div className="au">
      <aside className="au-side">
        <p className="au-lede">Proposals, invoices and receipts for freelancers and studios.</p>
        <p className="au-headline">Get paid for<br />your work</p>
        <PhoneArt />
      </aside>
      <main className="au-main">
        <div className="au-top">
          <KredoLogo href="/" tagline={false} />
          <Link href={other.href} className="au-switch"><other.Icon className="h-4 w-4" />{other.label}</Link>
        </div>
        <div className="au-form">
          <h1>{title}</h1>
          {children}
        </div>
        <div className="au-bottom">
          <span>© {new Date().getFullYear()} Kredo</span>
          <Link href="/">Back to home</Link>
        </div>
      </main>
    </div>
  )
}

export function Field({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> }) {
  const [shown, setShown] = useState(false)
  const secret = props.type === "password"
  return (
    <div className="au-field">
      <input {...props} type={secret && shown ? "text" : props.type} aria-label={label} placeholder={label} required />
      {secret && (
        <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"}>
          {shown ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>
      )}
    </div>
  )
}
