import { sendNotification, setVapidDetails } from "web-push"
import { prisma } from "@/lib/db"

/** Sends a notification to every phone or browser the user switched on. Never throws. */
export async function pushToUser(userId: string, message: { title: string; body: string; url: string }) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!publicKey || !privateKey) return
  try {
    setVapidDetails("https://kredo-gray.vercel.app", publicKey, privateKey)
    const devices = await prisma.pushSubscription.findMany({ where: { userId } })
    await Promise.all(
      devices.map(async (d) => {
        try {
          await sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify(message), { timeout: 5000 })
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode
          // The phone removed its permission, so forget it
          if (status === 404 || status === 410) await prisma.pushSubscription.delete({ where: { id: d.id } })
          else console.error("[PUSH] Failed:", status)
        }
      }),
    )
  } catch (e) {
    console.error("[PUSH] Failed:", e)
  }
}
