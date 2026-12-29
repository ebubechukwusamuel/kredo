"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { sendEmail, proposalEmail } from "@/lib/email"
import { formatMoney } from "@/lib/money"

export async function createProposal(formData: FormData) {
  const session = await auth()
  if (!session?.user) throw new Error("Not authenticated")

  const clientId = formData.get("clientId") as string
  const title = formData.get("title") as string
  const content = formData.get("content") as string
  const amount = formData.get("amount") as string

  if (!clientId || !title) throw new Error("Client and title are required")

  const owned = await prisma.client.findFirst({ where: { id: clientId, userId: session.user.id } })
  if (!owned) throw new Error("Client not found")

  await prisma.proposal.create({
    data: {
      userId: session.user.id,
      clientId,
      title,
      content: content || null,
      amount: amount ? parseFloat(amount) : null,
      status: "DRAFT",
    },
  })

  revalidatePath("/proposals")
  redirect("/proposals")
}

export async function updateProposalStatus(
  id: string,
  status: "SENT" | "ACCEPTED" | "DECLINED",
) {
  const session = await auth()
  if (!session?.user) throw new Error("Not authenticated")

  if (status === "SENT") {
    const proposal = await prisma.proposal.findFirst({
      where: { id, userId: session.user.id },
      include: { client: true, user: true },
    })
    if (!proposal) throw new Error("Proposal not found")
    // Only a first send emails the client; reopening does not.
    if (proposal.status === "DRAFT" && proposal.client.email) {
      const brandName = proposal.user.brandName || proposal.user.name || "Freelancer"
      const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://kredo-gray.vercel.app"
      const { subject, html } = proposalEmail({
        clientName: proposal.client.name,
        title: proposal.title,
        content: proposal.content || "",
        amount: proposal.amount ? formatMoney(proposal.amount, proposal.user.currency) : undefined,
        brandName,
        brandColor: proposal.user.brandColor || "#2F5BFF",
        link: `${siteUrl}/${proposal.user.slug || "freelancer"}/proposal/${proposal.id}`,
      })
      await sendEmail({ to: proposal.client.email, subject, html, fromName: brandName, replyTo: proposal.user.email })
    }
  }

  await prisma.proposal.updateMany({
    where: { id, userId: session.user.id },
    data: { status, ...(status === "SENT" ? { sentAt: new Date() } : status === "ACCEPTED" || status === "DECLINED" ? { respondedAt: new Date() } : {}) },
  })

  revalidatePath("/proposals")
  revalidatePath(`/proposals/${id}`)
}

export async function deleteProposal(id: string) {
  const session = await auth()
  if (!session?.user) throw new Error("Not authenticated")

  await prisma.proposal.deleteMany({
    where: { id, userId: session.user.id },
  })

  revalidatePath("/proposals")
  redirect("/proposals")
}
