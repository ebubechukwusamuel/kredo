"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"

async function update(id: string, data: { deadline?: Date; lastReminderAt?: null; startDate?: Date; status?: "ACTIVE" | "COMPLETED"; completedAt?: Date | null }) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Not authenticated")
  await prisma.project.updateMany({ where: { id, userId: session.user.id }, data })
  revalidatePath("/time")
  revalidatePath("/dashboard")
}

export async function setDeadline(id: string, formData: FormData) {
  const date = new Date(`${formData.get("deadline")}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) throw new Error("Choose a date")
  await update(id, { deadline: date, lastReminderAt: null })
}

export async function markDelivered(id: string) {
  await update(id, { status: "COMPLETED", completedAt: new Date() })
}

export async function reopenProject(id: string) {
  await update(id, { status: "ACTIVE", completedAt: null })
}
