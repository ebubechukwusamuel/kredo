"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { logActivity } from "@/lib/log"

export async function sendFeedback(form: FormData) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")
  const message = String(form.get("message") ?? "").trim().slice(0, 2000)
  if (!message) redirect("/feedback")
  // Stops one account flooding the inbox
  const recent = await prisma.feedback.count({ where: { userId: session.user.id, createdAt: { gt: new Date(Date.now() - 3_600_000) } } })
  if (recent < 10) {
    await prisma.feedback.create({ data: { userId: session.user.id, message } })
    await logActivity(session.user.id, "feedback", "Sent feedback")
  }
  redirect("/feedback?sent=1")
}

export async function dismissMessage(messageId: string) {
  const session = await auth()
  if (!session?.user?.id) return
  const mine = await prisma.message.findFirst({ where: { id: messageId, OR: [{ userId: null }, { userId: session.user.id }] } })
  if (!mine) return
  await prisma.messageRead.createMany({ data: [{ messageId, userId: session.user.id }], skipDuplicates: true })
  revalidatePath("/", "layout")
}
