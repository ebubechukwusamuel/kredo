"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireAdmin, isAdminEmail } from "@/lib/admin"
import { notAdmin } from "@/lib/admin-email"
import { sendEmail, clientNoticeEmail, getBaseUrl } from "@/lib/email"
import { pushToUser } from "@/lib/push"

const text = (form: FormData, name: string, max: number) => String(form.get(name) ?? "").trim().slice(0, max)

async function target(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true } })
  if (!user || isAdminEmail(user.email)) throw new Error("That account cannot be changed here")
  return user
}

export async function setSuspended(userId: string, suspended: boolean) {
  const admin = await requireAdmin()
  const user = await target(userId)
  await prisma.user.update({ where: { id: user.id }, data: { suspendedAt: suspended ? new Date() : null } })
  await prisma.activity.create({ data: { userId: admin.id, type: "admin", detail: `${suspended ? "Suspended" : "Restored"} ${user.email}` } })
  revalidatePath("/admin", "layout")
}

export async function deleteUser(userId: string, form: FormData) {
  const admin = await requireAdmin()
  const user = await target(userId)
  // Typing the email guards against deleting the wrong person
  if (text(form, "email", 200).toLowerCase() !== user.email.toLowerCase()) redirect(`/admin/users/${user.id}?wrong=1`)
  await prisma.user.delete({ where: { id: user.id } })
  await prisma.activity.deleteMany({ where: { userId: user.id } })
  await prisma.activity.create({ data: { userId: admin.id, type: "admin", detail: `Deleted the account ${user.email}` } })
  redirect("/admin/users")
}

export async function sendMessage(form: FormData) {
  await requireAdmin()
  const title = text(form, "title", 80)
  const body = text(form, "body", 1000)
  const userId = text(form, "userId", 60) || null
  if (!title || !body) redirect("/admin/messages")
  await prisma.message.create({ data: { userId, title, body } })

  const people = await prisma.user.findMany({
    where: { ...notAdmin(), suspendedAt: null, ...(userId ? { id: userId } : {}) },
    select: { id: true, email: true, name: true, brandColor: true },
  })
  const alsoEmail = form.get("email") === "on"
  const deliver = async (person: (typeof people)[number]) => {
      await pushToUser(person.id, { title, body: body.slice(0, 120), url: "/dashboard" })
      if (!alsoEmail) return
      // clientNoticeEmail escapes the text itself
      const { subject, html } = clientNoticeEmail({
        subject: title,
        heading: title,
        clientName: person.name || "there",
        lines: body.split("\n").filter(Boolean),
        button: "Open Kredo",
        link: `${getBaseUrl()}/dashboard`,
        brandColor: "#2F5BFF",
        brandName: "Kredo",
      })
      await sendEmail({ to: person.email, subject, html, fromName: "Kredo" })
  }
  // A few at a time, so the mail server is not flooded
  for (let i = 0; i < people.length; i += 5) await Promise.all(people.slice(i, i + 5).map(deliver))
  redirect("/admin/messages?sent=1")
}

export async function deleteMessage(id: string) {
  await requireAdmin()
  await prisma.message.deleteMany({ where: { id } })
  revalidatePath("/admin/messages")
}

export async function setFeedbackDone(id: string, done: boolean) {
  await requireAdmin()
  await prisma.feedback.updateMany({ where: { id }, data: { doneAt: done ? new Date() : null } })
  revalidatePath("/admin", "layout")
}

export async function clearErrors() {
  await requireAdmin()
  await prisma.appError.deleteMany({})
  revalidatePath("/admin", "layout")
}

export async function setRatingShown(userId: string, approved: boolean) {
  await requireAdmin()
  // Only what the person agreed to share can be approved
  await prisma.rating.updateMany({ where: { userId, ...(approved ? { mayShow: true } : {}) }, data: { approved } })
  revalidatePath("/admin", "layout")
}
