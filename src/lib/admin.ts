import { notFound } from "next/navigation"
import { auth } from "@/lib/auth"

/** The one account that may open /admin. With ADMIN_EMAIL unset, nobody can. */
export function isAdminEmail(email?: string | null) {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return !!admin && email?.trim().toLowerCase() === admin
}

/** Call at the top of every admin page and action. Everyone else sees "page not found". */
export async function requireAdmin() {
  const session = await auth()
  if (!session?.user?.id || !isAdminEmail(session.user.email)) notFound()
  return session.user
}
