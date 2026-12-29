import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { toTemplate } from "@/lib/invoice-templates"
import { drawReceipt } from "@/lib/receipt"

// A made-up payment in your own template, so you can see how your receipts look
export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return new Response("Not allowed", { status: 401 })
  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return new Response("Not found", { status: 404 })
  const bytes = await drawReceipt({
    number: "SAMPLE-R1",
    invoiceNumber: "SAMPLE",
    date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }),
    from: user.brandName || user.name || "Your Business",
    contact: [user.email, user.phone, user.address].filter(Boolean) as string[],
    color: user.brandColor || "#2F5BFF",
    template: toTemplate(user.invoiceTemplate),
    client: "Client Name",
    company: "Client Company",
    stage: "Deposit",
    description: "Website design",
    currency: user.currency,
    amount: 275000,
    total: 550000,
    paidToDate: 275000,
    balance: 275000,
  })
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="Sample receipt.pdf"', "Cache-Control": "private, no-store" },
  })
}
