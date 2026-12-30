"use server"

import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function finishTour() {
  const session = await auth()
  if (!session?.user?.id) return
  await prisma.user.updateMany({ where: { id: session.user.id, tourSeenAt: null }, data: { tourSeenAt: new Date() } })
}
