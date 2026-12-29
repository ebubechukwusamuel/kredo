import { receiptPdf } from "@/lib/receipt"

// The payment id cannot be guessed, so the client can open their receipt without an account
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const receipt = await receiptPdf(id)
  if (!receipt) return new Response("Not found", { status: 404 })
  return new Response(new Uint8Array(receipt.bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Receipt ${receipt.facts.number.replace(/[^\w-]/g, "")}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  })
}
