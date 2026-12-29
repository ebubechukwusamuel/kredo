import type { Client, Proposal, User } from "@/generated/prisma/client"
import type { InvoiceData } from "@/lib/invoice-templates"

/** The details a proposal shares with the invoice designs. */
export function proposalData(proposal: Proposal, owner: User, client: Client): InvoiceData {
  return {
    number: "",
    date: proposal.createdAt.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
    due: null,
    currency: owner.currency,
    items: [],
    subtotal: proposal.amount ?? 0,
    tax: 0,
    total: proposal.amount ?? 0,
    paid: 0,
    notes: null,
    terms: null,
    from: { name: owner.brandName || owner.name || "Freelancer", logoUrl: owner.logoUrl, company: owner.company ?? "", email: owner.email, phone: owner.phone ?? "", address: owner.address ?? "" },
    to: { name: client.name, company: client.company ?? "", email: client.email ?? "", phone: client.phone ?? "", address: client.address ?? "" },
    bank: { name: null, accountName: null, accountNumber: null },
  }
}
