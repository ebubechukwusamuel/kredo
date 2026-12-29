import { readFile } from "node:fs/promises"
import path from "node:path"
import fontkit from "@pdf-lib/fontkit"
import { PDFDocument, rgb, type PDFFont } from "pdf-lib"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"

const font = (name: string) => readFile(path.join(process.cwd(), "src/lib/fonts", name))

function colorOf(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return { fill: rgb(r, g, b), light: r * 0.299 + g * 0.587 + b * 0.114 > 0.63 }
}

/** Everything a receipt shows, as things stood when this payment was confirmed. */
export async function receiptFacts(paymentId: string) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { invoice: { include: { client: true, user: true, payments: true, items: true } } },
  })
  if (!payment || payment.status !== "CONFIRMED" || !payment.confirmedAt) return null
  const { invoice } = payment
  const upTo = invoice.payments
    .filter((p) => p.status === "CONFIRMED" && p.confirmedAt && p.confirmedAt <= payment.confirmedAt!)
    .reduce((sum, p) => sum + p.amount, 0)
  const balance = Math.max(invoice.total - upTo, 0)
  return {
    number: payment.receiptNumber || `${invoice.number}-R`,
    invoiceNumber: invoice.number,
    date: payment.confirmedAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" }),
    from: invoice.user.brandName || invoice.user.name || "Freelancer",
    contact: [invoice.user.email, invoice.user.phone, invoice.user.address].filter(Boolean) as string[],
    color: invoice.color || invoice.user.brandColor || "#2F5BFF",
    client: invoice.client.name,
    company: invoice.client.company,
    stage: payment.stageLabel || "Payment",
    description: invoice.items[0]?.description || "",
    currency: invoice.currency,
    amount: payment.amount,
    total: invoice.total,
    paidToDate: upTo,
    balance: balance < 0.01 ? 0 : balance,
  }
}

export async function receiptPdf(paymentId: string) {
  const facts = await receiptFacts(paymentId)
  if (!facts) return null

  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  const regular = await pdf.embedFont(await font("Inter_400Regular.ttf"))
  const bold = await pdf.embedFont(await font("Inter_700Bold.ttf"))
  const page = pdf.addPage([595, 842])
  pdf.setTitle(`Receipt ${facts.number}`)

  const ink = rgb(0.09, 0.09, 0.11)
  const soft = rgb(0.42, 0.43, 0.47)
  const rule = rgb(0.89, 0.9, 0.92)
  const brand = colorOf(facts.color)
  const onBrand = brand.light ? ink : rgb(1, 1, 1)
  const money = (n: number) => formatMoney(n, facts.currency)

  // Long names are shortened rather than running off the page
  const fit = (text: string, face: PDFFont, size: number, max: number) => {
    let out = text.replace(/\s+/g, " ")
    while (out.length > 1 && face.widthOfTextAtSize(out, size) > max) out = out.slice(0, -2) + "…"
    return out
  }
  const write = (text: string, x: number, y: number, size = 11, face = regular, color = ink, max = 300) =>
    page.drawText(fit(text, face, size, max), { x, y, size, font: face, color })
  const right = (text: string, y: number, size = 11, face = regular, color = ink) =>
    page.drawText(text, { x: 547 - face.widthOfTextAtSize(text, size), y, size, font: face, color })

  page.drawRectangle({ x: 0, y: 722, width: 595, height: 120, color: brand.fill })
  write(facts.from, 48, 782, 20, bold, onBrand, 290)
  write(facts.contact[0] || "", 48, 760, 10, regular, onBrand, 290)
  right("Receipt", 778, 30, bold, onBrand)
  right(facts.number, 758, 10, regular, onBrand)

  write("Received from", 48, 682, 10, regular, soft)
  write(facts.client, 48, 662, 15, bold)
  if (facts.company) write(facts.company, 48, 646, 10, regular, soft)
  right("Date received", 682, 10, regular, soft)
  right(facts.date, 662, 13, bold)

  page.drawRectangle({ x: 48, y: 530, width: 499, height: 88, color: rgb(0.965, 0.967, 0.975) })
  write("Amount received", 68, 590, 11, regular, soft)
  write(money(facts.amount), 68, 550, 30, bold, ink, 460)

  const rows: [string, string][] = [
    ["Payment for", `${facts.stage}, invoice ${facts.invoiceNumber}`],
    ...(facts.description ? ([["Work", facts.description]] as [string, string][]) : []),
    ["Method", "Bank transfer"],
    ["Invoice total", money(facts.total)],
    ["Paid so far", money(facts.paidToDate)],
    ["Balance left", money(facts.balance)],
  ]
  let y = 494
  for (const [label, value] of rows) {
    write(label, 48, y, 11, regular, soft)
    const shown = fit(value, bold, 11, 330)
    right(shown, y, 11, bold)
    page.drawLine({ start: { x: 48, y: y - 12 }, end: { x: 547, y: y - 12 }, thickness: 0.8, color: rule })
    y -= 32
  }

  const stamp = facts.balance ? "Part payment" : "Paid in full"
  const width = bold.widthOfTextAtSize(stamp, 14) + 36
  page.drawRectangle({ x: 48, y: y - 34, width, height: 34, borderColor: brand.light ? ink : brand.fill, borderWidth: 2 })
  write(stamp, 66, y - 22, 14, bold, brand.light ? ink : brand.fill)

  write("Thank you for your business.", 48, 92, 13, bold)
  write(facts.contact.join("   "), 48, 72, 9, regular, soft, 499)

  return { bytes: await pdf.save(), facts }
}
