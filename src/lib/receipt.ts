import { readFile } from "node:fs/promises"
import path from "node:path"
import fontkit from "@pdf-lib/fontkit"
import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type RGB } from "pdf-lib"
import { prisma } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { toTemplate, type TemplateId } from "@/lib/invoice-templates"

const font = (name: string) => readFile(path.join(process.cwd(), "src/lib/fonts", name))

function colorOf(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  // Lighter and darker shades of the one brand colour
  const mix = (to: number, amount: number) => rgb(r + (to - r) * amount, g + (to - g) * amount, b + (to - b) * amount)
  return { fill: rgb(r, g, b), light: r * 0.299 + g * 0.587 + b * 0.114 > 0.63, tint: mix(1, 0.91), pale: mix(1, 0.55), wash: mix(1, 0.96), deep: mix(0, 0.62) }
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
    color: invoice.user.brandColor || "#2F5BFF",
    template: toTemplate(invoice.user.invoiceTemplate),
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
  return { bytes: await drawReceipt(facts), facts }
}

export type ReceiptFacts = NonNullable<Awaited<ReturnType<typeof receiptFacts>>>

/** Draws the receipt in the same template the freelancer chose for invoices and proposals. */
export async function drawReceipt(facts: ReceiptFacts) {
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  const regular = await pdf.embedFont(await font("Inter_400Regular.ttf"))
  const bold = await pdf.embedFont(await font("Inter_700Bold.ttf"))
  const italic = await pdf.embedFont(StandardFonts.TimesRomanItalic)
  const page = pdf.addPage([595, 842])
  pdf.setTitle(`Receipt ${facts.number}`)

  const t: TemplateId = facts.template
  const ink = rgb(0.09, 0.09, 0.11)
  const soft = rgb(0.42, 0.43, 0.47)
  const rule = rgb(0.89, 0.9, 0.92)
  const white = rgb(1, 1, 1)
  const brand = colorOf(facts.color)
  const onBrand = brand.light ? ink : white
  const accent = brand.light ? brand.deep : brand.fill
  const money = (n: number) => formatMoney(n, facts.currency)

  // Left and right edges of the writing, moved in where a design has side art
  const L = t === "spine" ? 148 : t === "mosaic" ? 96 : t === "ticket" ? 96 : 48
  const R = t === "ticket" ? 499 : 547
  const W = R - L
  const mid = (L + R) / 2

  // Long names are shortened rather than running off the page
  const fit = (text: string, face: PDFFont, size: number, max: number) => {
    let out = text.replace(/\s+/g, " ")
    while (out.length > 1 && face.widthOfTextAtSize(out, size) > max) out = out.slice(0, -2) + "…"
    return out
  }
  const write = (text: string, x: number, y: number, size = 11, face = regular, color: RGB = ink, max = W) =>
    page.drawText(fit(text, face, size, max), { x, y, size, font: face, color })
  const right = (text: string, y: number, size = 11, face = regular, color: RGB = ink) =>
    page.drawText(text, { x: R - face.widthOfTextAtSize(text, size), y, size, font: face, color })
  const centre = (text: string, y: number, size = 11, face = regular, color: RGB = ink, max = W) => {
    const shown = fit(text, face, size, max)
    page.drawText(shown, { x: mid - face.widthOfTextAtSize(shown, size) / 2, y, size, font: face, color })
  }
  const box = (x: number, y: number, width: number, height: number, color: RGB) => page.drawRectangle({ x, y, width, height, color })
  const line = (y: number, color: RGB = rule, thickness = 0.8, x1 = L, x2 = R) =>
    page.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness, color })
  const email = facts.contact[0] || ""

  // Paper and side art
  if (["soft", "orbit", "spine", "ledger"].includes(t)) box(0, 0, 595, 842, brand.wash)
  if (t === "mosaic") {
    box(0, 0, 54, 842, brand.tint)
    for (let y = 815; y > -90; y -= 120) {
      page.drawCircle({ x: 27, y, size: 26, color: brand.fill })
      page.drawSvgPath("M 0 54 L 54 0 L 54 54 Z", { x: 0, y: y - 33, color: brand.pale })
    }
    box(54, 0, 3, 842, brand.fill)
  }
  if (t === "orbit") {
    for (const [x, y, size] of [[560, 812, 150], [-30, 250, 130], [500, -30, 120]]) {
      for (let k = 6; k > 0; k--) page.drawCircle({ x, y, size: (size * k) / 6, color: brand.fill, opacity: 0.06 })
    }
  }
  if (t === "spine") {
    box(0, 0, 108, 842, brand.tint)
    box(108, 0, 2, 842, brand.fill)
    page.drawText("RECEIPT", { x: 82, y: 60, size: 62, font: bold, color: accent, rotate: degrees(90) })
  }
  if (t === "ledger") {
    box(28, 0, 0.8, 842, brand.pale)
    box(33, 0, 0.8, 842, brand.pale)
  }
  if (t === "ticket") {
    box(0, 0, 60, 842, brand.tint)
    box(535, 0, 60, 842, brand.tint)
  }
  if (t === "frame") page.drawRectangle({ x: 8, y: 8, width: 579, height: 826, borderColor: brand.fill, borderWidth: 16 })

  // Header
  if (t === "midnight") {
    box(0, 722, 595, 120, brand.deep)
    box(0, 716, 595, 6, brand.fill)
    write(facts.from, L, 784, 20, bold, white, 290)
    write(email, L, 762, 10, regular, brand.pale, 290)
    right("Receipt", 780, 30, bold, white)
    right(facts.number, 760, 10, regular, brand.pale)
  } else if (t === "wave") {
    page.drawEllipse({ x: 297.5, y: 752, xScale: 420, yScale: 48, color: brand.fill })
    box(0, 752, 595, 90, brand.fill)
    write(facts.from, L, 784, 20, bold, onBrand, 290)
    write(email, L, 762, 10, regular, onBrand, 290)
    right("Receipt", 780, 30, bold, onBrand)
    right(facts.number, 760, 10, regular, onBrand)
  } else if (t === "crimson") {
    box(0, 830, 595, 12, brand.fill)
    centre(facts.from, 784, 22, bold)
    write(facts.number, L, 734, 10, regular, soft)
    right("RECEIPT", 726, 36, bold)
    line(712, brand.fill, 2)
  } else if (t === "frame" || t === "ticket") {
    if (t === "frame") centre("R E C E I P T", 784, 24, bold, accent)
    centre(facts.from, t === "frame" ? 756 : 788, t === "frame" ? 16 : 22, bold)
    if (t === "ticket") {
      const w = bold.widthOfTextAtSize("Receipt", 12) + 36
      page.drawSvgPath(`M 12 0 H ${w - 12} A 12 12 0 0 1 ${w - 12} 24 H 12 A 12 12 0 0 1 12 0 Z`, { x: mid - w / 2, y: 778, color: brand.fill })
      centre("Receipt", 761, 12, bold, onBrand)
    }
    centre(facts.number, 732, 10, regular, soft)
    line(718)
  } else if (t === "soft") {
    write("Receipt.", L, 778, 34, bold, accent)
    write(facts.number, L, 758, 10, regular, soft)
    right(fit(facts.from, bold, 18, 250), 786, 18, bold)
    right(email, 766, 10, regular, soft)
    line(730)
  } else if (t === "swiss") {
    const name = fit(facts.from, bold, 16, 280)
    box(L, 780, bold.widthOfTextAtSize(name, 16) + 28, 34, brand.fill)
    write(name, L + 14, 791, 16, bold, onBrand, 290)
    write("RECEIPT", L, 718, 52, bold)
    right(facts.number, 720, 10, regular, soft)
  } else if (t === "spine") {
    right(fit(facts.from, bold, 20, W), 786, 20, bold)
    right(email, 766, 10, regular, soft)
    right(facts.number, 746, 10, regular, soft)
    line(724, brand.fill, 1.5)
  } else {
    // classic, mosaic, orbit, mono and ledger: name on the left, title on the right
    const x = t === "mono" ? L + 34 : L
    if (t === "mono") box(L, 780, 24, 24, brand.fill)
    write(facts.from, x, 786, 20, bold, ink, 270)
    write(email, x, 766, 10, regular, soft, 270)
    if (t === "ledger") right("Receipt", 778, 34, italic, accent)
    else if (t === "mono") right("RECEIPT", 780, 28, bold)
    else right("Receipt", 778, t === "orbit" ? 38 : 30, bold, t === "orbit" ? ink : accent)
    right(facts.number, 758, 10, regular, soft)
    if (t === "classic") line(736, brand.fill, 2.5)
    if (t === "ledger") {
      line(740, ink, 1)
      line(736, ink, 1)
    }
  }

  // Who paid, and when
  if (t === "mono") box(L - 14, 632, W + 28, 70, brand.tint)
  write("Received from", L, 682, 10, bold, t === "mono" || t === "swiss" ? ink : accent)
  write(facts.client, L, 662, 15, bold, ink, W - 160)
  if (facts.company) write(facts.company, L, 646, 10, regular, soft, W - 160)
  right("Date received", 682, 10, bold, t === "mono" || t === "swiss" ? ink : accent)
  right(facts.date, 662, 13, bold)

  // The amount
  const solid = ["mosaic", "crimson", "midnight"].includes(t)
  const amountInk = solid ? (t === "midnight" ? white : onBrand) : ink
  if (solid) box(L, 530, W, 88, t === "midnight" ? brand.deep : brand.fill)
  else if (t === "ticket" || t === "swiss") {
    line(618, ink, 1.5)
    line(530, ink, 1.5)
  } else box(L, 530, W, 88, ["soft", "orbit", "spine", "ledger"].includes(t) ? brand.tint : brand.wash)
  write("Amount received", L + 20, 590, 11, regular, solid ? amountInk : soft)
  write(money(facts.amount), L + 20, 550, 30, bold, amountInk, W - 40)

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
    write(label, L, y, 11, regular, soft)
    right(fit(value, bold, 11, W - 110), y, 11, bold)
    line(y - 12, t === "ledger" ? brand.pale : rule)
    y -= 32
  }

  const stamp = facts.balance ? "Part payment" : "Paid in full"
  const width = bold.widthOfTextAtSize(stamp, 14) + 36
  page.drawRectangle({ x: L, y: y - 34, width, height: 34, borderColor: accent, borderWidth: 2 })
  write(stamp, L + 18, y - 22, 14, bold, accent)

  // Footer
  const footInk = t === "crimson" ? onBrand : t === "orbit" ? white : ink
  if (t === "crimson") box(0, 0, 595, 118, brand.fill)
  if (t === "orbit") box(0, 54, 500, 62, brand.deep)
  write("Thank you for your business.", L, 92, 13, bold, footInk)
  write(facts.contact.join("   "), L, 72, 9, regular, t === "crimson" || t === "orbit" ? footInk : soft)

  return pdf.save()
}
