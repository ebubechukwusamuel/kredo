"use server"

import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { fileType, MAX_FILES, MAX_STORED_BYTES_PER_USER, MAX_TOTAL_BYTES } from "@/lib/files"
import { confirmedTotal, covers } from "@/lib/payments"
import { revalidatePath } from "next/cache"
import { pushToUser } from "@/lib/push"
import { sendEmail, newRequestEmail, deliveryEmail, finalPaymentReminderEmail, getBaseUrl } from "@/lib/email"

export async function submitProjectRequest(slug: string, formData: FormData) {
  const user = await prisma.user.findUnique({ where: { slug } })
  if (!user || user.suspendedAt) return { success: false, error: "This page is no longer available." }

  // Hidden field that people never see. Only spam bots fill it in.
  if (formData.get("website")) return { success: true }

  const field = (name: string, max = 200) => ((formData.get(name) as string) || "").trim().slice(0, max)

  const clientName = field("clientName")
  const clientEmail = field("clientEmail")
  const clientPhone = field("clientPhone", 40)
  const company = field("company")
  const projectType = field("projectType")
  const budget = user.budgetMode === "off" ? "" : field("budget")
  const extraAnswer = user.extraQuestion ? field("extraAnswer", 500) : ""
  const description = field("description", 4000)
  const features = field("features", 4000)
  const referenceUrls = field("referenceUrls", 2000)
  const timeline = field("timeline")
  const projectName = field("projectName") || `${projectType} for ${company || clientName}`

  if (!clientName || !projectType || (user.budgetMode === "required" && !budget) || !description || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
    return { success: false, error: "Please fill in every field marked with *." }
  }

  const files = user.fileMode === "off" ? [] : formData.getAll("files").filter((f): f is File => typeof f !== "string" && f.size > 0)
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0)
  if (user.fileMode === "required" && !files.length) {
    return { success: false, error: "Please add at least one document or image." }
  }
  if (files.length > MAX_FILES || totalBytes > MAX_TOTAL_BYTES || files.some((f) => !fileType(f.name))) {
    return { success: false, error: "Please attach up to 4 supported files, 4 MB in total." }
  }
  if (files.length) {
    const stored = await prisma.requestFile.aggregate({ where: { request: { userId: user.id } }, _sum: { size: true } })
    if ((stored._sum.size ?? 0) + totalBytes > MAX_STORED_BYTES_PER_USER) {
      return { success: false, error: "Files cannot be received right now. Please remove them and share a link instead." }
    }
  }

  // Stops a double tap or a script from filling the inbox
  const recent = await prisma.projectRequest.count({
    where: { userId: user.id, clientEmail, createdAt: { gt: new Date(Date.now() - 60_000) } },
  })
  if (recent) return { success: false, error: "We already received your request. Please wait a minute before sending another." }

  // Add new clients, and only fill in blanks for existing ones: this page is public,
  // so it must never overwrite details the freelancer already saved.
  const existingClient = await prisma.client.findFirst({
    where: { userId: user.id, email: clientEmail },
  })

  if (existingClient) {
    await prisma.client.update({
      where: { id: existingClient.id },
      data: {
        phone: existingClient.phone || clientPhone || null,
        company: existingClient.company || company || null,
      },
    })
  } else {
    await prisma.client.create({
      data: {
        userId: user.id,
        name: clientName,
        email: clientEmail,
        phone: clientPhone,
        company,
      },
    })
  }

  const attachments = await Promise.all(
    files.map(async (file) => ({
      name: file.name.slice(-150),
      type: fileType(file.name),
      size: file.size,
      data: new Uint8Array(await file.arrayBuffer()),
    })),
  )

  const request = await prisma.projectRequest.create({
    data: {
      files: { create: attachments },
      userId: user.id,
      clientName,
      clientEmail,
      clientPhone,
      company,
      projectName,
      projectType,
      budget,
      extraQuestion: extraAnswer ? user.extraQuestion : null,
      extraAnswer,
      description,
      features,
      referenceUrls,
      timeline,
    },
  })

  try {
    const { subject, html } = newRequestEmail({
      freelancerName: user.name || user.brandName || "Freelancer",
      clientName,
      projectName,
      requestLink: `${getBaseUrl()}/requests/${request.id}`,
    })
    await sendEmail({ to: user.email, subject, html, fromName: clientName, replyTo: clientEmail })
  } catch (e) {
    console.error("[REQUEST EMAIL] Failed to send to freelancer:", e)
  }
  await pushToUser(user.id, { title: "New project request", body: `${clientName}: ${projectName}`, url: `/requests/${request.id}` })

  return { success: true }
}

export async function getProjectRequests() {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Not authenticated")

  return prisma.projectRequest.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  })
}

export async function updateRequestStatus(id: string, status: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Not authenticated")

  await prisma.projectRequest.update({
    where: { id, userId: session.user.id },
    data: { status },
  })

  revalidatePath("/requests")
}

export async function linkInvoiceToRequest(requestId: string, invoiceId: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Not authenticated")

  await prisma.projectRequest.update({
    where: { id: requestId, userId: session.user.id },
    data: { invoiceId, status: "INVOICE_SENT" },
  })

  revalidatePath(`/requests/${requestId}`)
}

export async function submitDelivery(requestId: string, deliveryLink: string) {
  const session = await auth()
  if (!session?.user?.id) throw new Error("Not authenticated")

  const req = await prisma.projectRequest.findFirst({
    where: { id: requestId, userId: session.user.id },
    include: { user: true, invoice: { include: { payments: true } } },
  })
  if (!req) throw new Error("Request not found")

  await prisma.projectRequest.update({
    where: { id: requestId },
    data: { deliveryLink, deliveredAt: new Date(), status: "DELIVERED" },
  })

  try {
    const brandName = req.user.brandName || req.user.name || "Freelancer"
    const brandColor = req.user.brandColor || "#2F5BFF"

    const { subject, html } = deliveryEmail({
      clientName: req.clientName,
      projectName: req.projectName,
      deliveryLink,
      brandColor,
      brandName,
    })
    await sendEmail({ to: req.clientEmail, subject, html, fromName: brandName, replyTo: req.user.email })
  } catch (e) {
    console.error("[DELIVERY EMAIL] Failed to send to client:", e)
  }

  // Send final payment reminder if there's an invoice with remaining balance
  if (req.invoice && req.invoice.depositPaid && !covers(confirmedTotal(req.invoice.payments), req.invoice.total)) {
    try {
      const brandName = req.user.brandName || req.user.name || "Freelancer"
      const brandColor = req.user.brandColor || "#2F5BFF"
      const slug = req.user.slug || "freelancer"
      const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://kredo-gray.vercel.app"
      const paymentLink = `${siteUrl}/${slug}/invoice/${req.invoice.id}`
      const remainingBalance = req.invoice.total - confirmedTotal(req.invoice.payments)

      const { subject, html } = finalPaymentReminderEmail({
        clientName: req.clientName,
        projectName: req.projectName,
        remainingBalance: formatMoney(remainingBalance, req.invoice.currency),
        invoiceNumber: req.invoice.number,
        paymentLink,
        brandColor,
        brandName,
      })
      await sendEmail({
        to: req.clientEmail,
        subject,
        html,
        fromName: brandName,
        replyTo: req.user.email,
      })
    } catch (e) {
      console.error("[FINAL PAYMENT EMAIL] Failed to send to client:", e)
    }
  }

  revalidatePath(`/requests/${requestId}`)
}
