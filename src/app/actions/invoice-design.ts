"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { isHexColor, toTemplate } from "@/lib/invoice-templates"

export async function saveTemplate({ template, color }: { template: string; color: string }) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Not authenticated")
  if (!isHexColor(color)) throw new Error("Choose a valid colour")
  await prisma.user.update({ where: { id: session.user.id }, data: { invoiceTemplate: toTemplate(template), brandColor: color } })
  revalidatePath("/", "layout")
}
