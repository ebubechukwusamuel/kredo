"use server"

import { hash } from "bcryptjs"
import { prisma } from "@/lib/db"
import { clientNoticeEmail, getBaseUrl, sendEmail } from "@/lib/email"
import { findByEmail } from "@/lib/find-user"
import { makeResetToken, readResetToken } from "@/lib/reset-token"

/** Always answers the same way, so nobody can find out which emails have accounts. */
export async function requestReset(email: string) {
  const user = await findByEmail(email)
  if (!user) return
  // At most one link every two minutes
  const claimed = await prisma.user.updateMany({
    where: { id: user.id, OR: [{ resetSentAt: null }, { resetSentAt: { lt: new Date(Date.now() - 120_000) } }] },
    data: { resetSentAt: new Date() },
  })
  if (!claimed.count) return
  const { subject, html } = clientNoticeEmail({
    subject: "Reset your Kredo password",
    heading: "Reset your password",
    clientName: user.name || "there",
    lines: ["Tap the button to choose a new password. The link works once, for one hour.", "If you did not ask for this, ignore this email. Your password stays the same."],
    button: "Choose a new password",
    link: `${getBaseUrl()}/reset-password?token=${encodeURIComponent(makeResetToken(user))}`,
    brandColor: "#2F5BFF",
    brandName: "Kredo",
  })
  try {
    await sendEmail({ to: user.email, subject, html, fromName: "Kredo" })
  } catch (e) {
    console.error("[RESET EMAIL] Failed to send:", e)
  }
}

export async function resetPassword(token: string, password: string) {
  if (password.length < 8) return { error: "Use at least 8 characters for your password" }
  const user = await readResetToken(token)
  if (!user) return { error: "This link has expired or was already used. Ask for a new one." }
  await prisma.user.update({ where: { id: user.id }, data: { password: await hash(password, 12) } })
  return { email: user.email }
}
