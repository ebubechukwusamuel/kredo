import { prisma } from "@/lib/db"

export async function logActivity(userId: string, type: string, detail: string) {
  try {
    await prisma.activity.create({ data: { userId, type, detail: detail.slice(0, 300) } })
  } catch (e) {
    console.error("[ACTIVITY] Failed:", e)
  }
}

export async function logError(kind: string, error: unknown) {
  try {
    const message = error instanceof Error ? error.message : typeof error === "string" ? error : JSON.stringify(error)
    await prisma.appError.create({ data: { kind: kind.slice(0, 100), message: message.slice(0, 1000) } })
  } catch (e) {
    console.error("[ERROR LOG] Failed:", e)
  }
}
