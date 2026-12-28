"use server"

import { revalidatePath } from "next/cache"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { readWorkFields } from "@/lib/intake"
import { RESERVED_SLUGS, toSlug } from "@/lib/slug"

export async function completeOnboarding(formData: FormData) {
  const session = await auth()
  if (!session?.user?.id) return { error: "Please sign in again." }

  const field = (name: string) => ((formData.get(name) as string) || "").trim()
  const company = field("company")
  const slug = toSlug(field("slug"))
  const rate = parseFloat(field("rate"))

  if (!company || !field("workType")) return { error: "Please fill in your name and kind of work." }
  if (!slug || RESERVED_SLUGS.has(slug)) return { error: "Please choose a different link name." }
  const taken = await prisma.user.findUnique({ where: { slug } })
  if (taken && taken.id !== session.user.id) return { error: "That link name is taken. Try another one." }

  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { brandName: true } })

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      company,
      brandName: user?.brandName || company,
      title: field("title") || null,
      currency: field("currency") || "USD",
      rate: Number.isFinite(rate) ? rate : null,
      slug,
      ...readWorkFields(formData),
    },
  })

  revalidatePath("/dashboard")
  return { error: null }
}
