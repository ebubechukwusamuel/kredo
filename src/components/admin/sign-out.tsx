"use client"

import { signOut } from "next-auth/react"

export function AdminSignOut() {
  return <button type="button" className="ad-out" onClick={() => signOut({ redirectTo: "/admin/login" })}>Sign out</button>
}
