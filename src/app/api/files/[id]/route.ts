import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { isAdminEmail } from "@/lib/admin"

// Only the freelancer who received the request can download its files
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return new Response("Please sign in", { status: 401 })

  const { id } = await params
  const file = await prisma.requestFile.findFirst({ where: { id, ...(isAdminEmail(session.user.email) ? {} : { request: { userId: session.user.id } }) } })
  if (!file) return new Response("Not found", { status: 404 })

  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  })
}
