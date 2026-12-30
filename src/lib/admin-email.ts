/** The one account that may open /admin. With ADMIN_EMAIL unset, nobody can. */
export function isAdminEmail(email?: string | null) {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return !!admin && email?.trim().toLowerCase() === admin
}

/** The admin is not a user: leave that account out of every user list and count. */
export function notAdmin() {
  const admin = process.env.ADMIN_EMAIL?.trim()
  return admin ? { NOT: { email: { equals: admin, mode: "insensitive" as const } } } : {}
}
