"use server"

import { AuthError } from "next-auth"
import { signIn } from "@/lib/auth"
import { isAdminEmail } from "@/lib/admin-email"

/** Only the admin email can get in here. Every failure reads the same, so nothing is given away. */
export async function adminLogin(_: string, form: FormData): Promise<string> {
  const email = String(form.get("email") ?? "").trim()
  const password = String(form.get("password") ?? "")
  const refused = "That email and password do not open the admin. After several wrong tries, wait 15 minutes."
  if (!isAdminEmail(email) || !password) return refused
  try {
    // on success this throws the redirect to /admin
    await signIn("credentials", { email, password, redirectTo: "/admin" })
  } catch (e) {
    if (e instanceof AuthError) return refused
    throw e
  }
  return ""
}
