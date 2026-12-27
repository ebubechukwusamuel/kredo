import { cache } from "react"
import { prisma } from "@/lib/db"

// The default currency chosen in Settings
export const userCurrency = cache(async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { currency: true } })
  return user?.currency || "USD"
})
