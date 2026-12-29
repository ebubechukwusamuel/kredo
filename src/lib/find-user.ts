import { prisma } from "./db"

/** Finds an account whatever capitals or spaces were typed around the email. */
export async function findByEmail(email: string) {
  const typed = email.trim()
  return (
    (await prisma.user.findUnique({ where: { email: typed } })) ??
    (await prisma.user.findFirst({ where: { email: { equals: typed, mode: "insensitive" } } }))
  )
}
