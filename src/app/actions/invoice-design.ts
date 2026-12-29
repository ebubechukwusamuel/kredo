"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { isHexColor, toTemplate } from "@/lib/invoice-templates"

export async function saveInvoiceDesign({ template, color, scope, invoiceId }: { template: string; color: string; scope: "invoice" | "default"; invoiceId?: string }) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Not authenticated")
  if (!isHexColor(color)) throw new Error("Choose a valid colour")
  const userId = session.user.id
  const design = toTemplate(template)

  if (scope === "default") {
    await prisma.user.update({ where: { id: userId }, data: { invoiceTemplate: design, brandColor: color } })
  }
  if (invoiceId) {
    // Making it the default also clears this invoice's own choice, so it follows the default
    await prisma.invoice.updateMany({
      where: { id: invoiceId, userId },
      data: scope === "invoice" ? { template: design, color } : { template: null, color: null },
    })
    revalidatePath(`/invoices/${invoiceId}`)
  }
  revalidatePath("/settings")
  revalidatePath("/proposals", "layout")
}
