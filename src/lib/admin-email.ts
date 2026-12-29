/** The one account that may open /admin. With ADMIN_EMAIL unset, nobody can. */
export function isAdminEmail(email?: string | null) {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return !!admin && email?.trim().toLowerCase() === admin
}
