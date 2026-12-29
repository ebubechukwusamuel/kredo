import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { isAdminEmail } from "@/lib/admin"

// Only the freelancer who is being paid can see the proof
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return new Response("Please sign in", { status: 401 })
  const { id } = await params
  const proof = await prisma.paymentProof.findFirst({ where: { paymentId: id, ...(isAdminEmail(session.user.email) ? {} : { payment: { invoice: { userId: session.user.id } } }) } })
  if (!proof) return new Response("Not found", { status: 404 })
  return new Response(new Uint8Array(proof.data), {
    headers: {
      "Content-Type": proof.type,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(proof.name)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  })
}
