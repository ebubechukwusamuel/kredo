import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { isAdminEmail } from "@/lib/admin-email"

export { isAdminEmail }

/** Call at the top of every admin page and action. A layout alone does not protect a page. */
export async function requireAdmin() {
  const session = await auth()
  if (!session?.user?.id || !isAdminEmail(session.user.email)) redirect("/admin/login")
  return session.user
}
