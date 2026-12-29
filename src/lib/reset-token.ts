import { createHmac, timingSafeEqual } from "node:crypto"
import { prisma } from "@/lib/db"

const secret = () => {
  const s = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET
  if (!s) throw new Error("AUTH_SECRET is not set")
  return s
}

// The old password is part of the signature, so a link stops working once it has been used
const sign = (userId: string, expires: number, password: string | null) =>
  createHmac("sha256", secret()).update(`reset|${userId}|${expires}|${password ?? ""}`).digest("base64url")

export function makeResetToken(user: { id: string; password: string | null }) {
  const expires = Date.now() + 60 * 60 * 1000
  return `${user.id}.${expires}.${sign(user.id, expires, user.password)}`
}

/** The account a link belongs to, or null if it is wrong, used or older than an hour. */
export async function readResetToken(token: string) {
  const [userId, expiresText, signature] = token.split(".")
  const expires = Number(expiresText)
  if (!userId || !signature || !(expires > Date.now())) return null
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return null
  const good = Buffer.from(sign(user.id, expires, user.password))
  const given = Buffer.from(signature)
  return good.length === given.length && timingSafeEqual(good, given) ? user : null
}
