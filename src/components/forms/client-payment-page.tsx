"use client"

import { formatMoney } from "@/lib/money"
import { useRef } from "react"
import { Printer } from "lucide-react"
import { KredoMark, KredoWordmark } from "@/components/kredo-logo"
import { PaymentPanel, type ClientPayments } from "@/components/forms/payment-panel"
import { InvoiceDocument } from "@/components/invoice/invoice-document"
import type { InvoiceData } from "@/lib/invoice-templates"

interface ClientPaymentPageProps {
  invoice: {
    number: string
    amount: number
    total: number
    currency: string
    items: Array<{
      description: string
      quantity: number
      rate: number
      amount: number
    }>
    terms: string | null
    notes: string | null
    tax: number
    paid: number
    issuedOn: string
    dueOn: string | null
    template: string
  }
  client: {
    name: string
    email: string
    company: string
    phone: string
    address: string
  }
  freelancer: {
    name: string
    brandColor: string
    logoUrl: string | null
    bankName: string | null
    bankAccountName: string | null
    bankAccountNumber: string | null
    email: string
    phone: string
    address: string
    company: string
  }
  payments: ClientPayments
}

const formatCurrency = formatMoney

export function ClientPaymentPage({
  invoice,
  freelancer,
  client,
  payments,
}: ClientPaymentPageProps) {
  const printRef = useRef<HTMLDivElement>(null)
  const color = freelancer.brandColor

  const data: InvoiceData = {
    number: invoice.number,
    date: invoice.issuedOn,
    due: invoice.dueOn,
    currency: invoice.currency,
    items: invoice.items,
    subtotal: invoice.amount,
    tax: invoice.tax,
    total: invoice.total,
    paid: invoice.paid,
    notes: invoice.notes,
    terms: invoice.terms,
    from: { name: freelancer.name, logoUrl: freelancer.logoUrl, company: freelancer.company, email: freelancer.email, phone: freelancer.phone, address: freelancer.address },
    to: client,
    bank: { name: freelancer.bankName, accountName: freelancer.bankAccountName, accountNumber: freelancer.bankAccountNumber },
  }

  function handlePrint() {
    window.print()
  }

  return (
    <>
      <style>{`
        .kp-wrap {
          background: #09090B;
          color: #FAFAFA;
          min-height: 100vh;
          font-family: system-ui, -apple-system, sans-serif;
        }
        .kp-container {
          max-width: 800px;
          margin: 0 auto;
          padding: 40px 24px;
        }
        .kp-print-btn-wrap {
          text-align: right;
          margin-bottom: 16px;
        }
        .kp-print-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          border: 1px solid rgba(255,255,255,0.1);
          background: rgba(255,255,255,0.05);
          color: #FAFAFA;
          cursor: pointer;
        }
        .kp-card {
          background: rgba(255,255,255,0.02);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 16px;
          overflow: hidden;
        }
        .kp-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 32px 32px 24px;
          border-bottom: 1px solid rgba(255,255,255,0.06);
        }
        .kp-header-left {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .kp-header-name {
          font-size: 22px;
          font-weight: 800;
          margin-bottom: 4px;
          letter-spacing: -0.03em;
        }
        .kp-header-sub {
          font-size: 12px;
          color: rgba(255,255,255,0.35);
          font-weight: 500;
        }
        .kp-header-right {
          text-align: right;
          flex-shrink: 0;
        }
        .kp-header-label {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: rgba(255,255,255,0.35);
          margin-bottom: 4px;
        }
        .kp-header-number {
          font-size: 22px;
          font-weight: 700;
          color: #FAFAFA;
          letter-spacing: -0.02em;
        }
        .kp-header-date {
          font-size: 13px;
          color: rgba(255,255,255,0.4);
          margin-top: 4px;
        }
        .kp-addresses {
          display: flex;
          justify-content: space-between;
          padding: 24px 32px;
          border-bottom: 1px solid rgba(255,255,255,0.06);
          gap: 24px;
        }
        .kp-address-block {
          width: 45%;
        }
        .kp-address-block:last-child {
          text-align: right;
        }
        .kp-address-label {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: rgba(255,255,255,0.3);
          margin-bottom: 8px;
        }
        .kp-address-name {
          font-size: 16px;
          font-weight: 600;
          color: #FAFAFA;
          margin-bottom: 2px;
        }
        .kp-address-line {
          font-size: 12px;
          color: rgba(255,255,255,0.45);
          line-height: 1.5;
        }
        .kp-body {
          padding: 24px 32px;
        }
        .kp-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
        }
        .kp-table th {
          padding: 10px 8px 10px 0;
          text-align: left;
          color: rgba(255,255,255,0.35);
          font-weight: 600;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          border-bottom: 1px solid rgba(255,255,255,0.06);
        }
        .kp-table th:nth-child(n+2) {
          text-align: right;
          padding: 10px 8px;
        }
        .kp-table th:last-child {
          padding: 10px 0 10px 8px;
        }
        .kp-table td {
          padding: 14px 8px 14px 0;
          color: #FAFAFA;
          font-weight: 500;
          border-bottom: 1px solid rgba(255,255,255,0.04);
        }
        .kp-table td:nth-child(n+2) {
          text-align: right;
          color: rgba(255,255,255,0.6);
          font-weight: 400;
          padding: 14px 8px;
        }
        .kp-table td:last-child {
          text-align: right;
          color: #FAFAFA;
          font-weight: 600;
          padding: 14px 0 14px 8px;
        }
        .kp-totals-wrap {
          margin-top: 20px;
          border-top: 1px solid rgba(255,255,255,0.06);
          padding-top: 16px;
          display: flex;
          justify-content: flex-end;
        }
        .kp-totals {
          min-width: 280px;
        }
        .kp-totals-row {
          display: flex;
          justify-content: space-between;
          padding: 4px 0;
        }
        .kp-totals-label {
          font-size: 13px;
          color: rgba(255,255,255,0.4);
        }
        .kp-totals-value {
          font-size: 14px;
          color: #FAFAFA;
          font-weight: 600;
        }
        .kp-totals-deposit {
          display: flex;
          align-items: baseline;
          gap: 24px;
          justify-content: space-between;
          padding: 8px 0 0;
          margin-top: 4px;
          border-top: 1px solid rgba(255,255,255,0.08);
        }
        .kp-deposit-label {
          font-size: 14px;
          font-weight: 700;
        }
        .kp-deposit-value {
          font-size: 20px;
          font-weight: 800;
        }
        .kp-bank-section {
          margin: 0 32px 32px;
          border-radius: 12px;
          border: 1px dashed rgba(255,255,255,0.12);
          background: rgba(255,255,255,0.02);
          padding: 24px;
        }
        .kp-bank-title {
          font-size: 13px;
          font-weight: 700;
          color: #FAFAFA;
          margin-bottom: 4px;
        }
        .kp-bank-sub {
          font-size: 12px;
          color: rgba(255,255,255,0.4);
          margin-bottom: 16px;
        }
        .kp-bank-grid {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        .kp-bank-card {
          flex: 1;
          min-width: 140px;
          padding: 12px 14px;
          border-radius: 8px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.05);
        }
        .kp-bank-card-label {
          font-size: 10px;
          color: rgba(255,255,255,0.3);
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 4px;
        }
        .kp-bank-card-value {
          font-size: 13px;
          font-weight: 600;
          color: #FAFAFA;
        }
        .kp-bank-card-value.mono {
          font-family: monospace;
        }
        .kp-bank-actions {
          display: flex;
          gap: 8px;
          margin-top: 16px;
        }
        .kp-btn-copy {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 12px 16px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          border: 1px solid rgba(255,255,255,0.1);
          background: rgba(255,255,255,0.03);
          color: #FAFAFA;
          cursor: pointer;
          flex: 1;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        .kp-btn-pay {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 12px 24px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 700;
          border: none;
          color: #FAFAFA;
          cursor: pointer;
          flex: 1;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        .kp-terms {
          margin: 0 32px 32px;
          padding: 20px 24px;
          border-radius: 12px;
          background: rgba(255,255,255,0.015);
          border: 1px solid rgba(255,255,255,0.05);
        }
        .kp-terms-label {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: rgba(255,255,255,0.3);
          margin-bottom: 10px;
        }
        .kp-terms-text {
          font-size: 12px;
          color: rgba(255,255,255,0.45);
          line-height: 1.6;
          white-space: pre-wrap;
        }
        .kp-footer {
          margin-top: 24px;
          text-align: center;
          font-size: 12px;
          color: rgba(255,255,255,0.2);
          padding: 16px 0;
        }

        @media (max-width: 640px) {
          .kp-container {
            padding: 12px 8px !important;
          }
          .kp-header {
            flex-direction: column !important;
            gap: 12px !important;
            padding: 20px 16px 16px !important;
          }
          .kp-header-right {
            text-align: left !important;
            width: 100% !important;
          }
          .kp-addresses {
            flex-direction: column !important;
            padding: 20px 16px !important;
          }
          .kp-address-block {
            width: 100% !important;
          }
          .kp-address-block:last-child {
            text-align: left !important;
          }
          .kp-body {
            padding: 16px !important;
          }
          .kp-table {
            font-size: 12px !important;
          }
          .kp-table th,
          .kp-table td {
            padding: 8px 4px !important;
          }
          .kp-table th:last-child,
          .kp-table td:last-child {
            padding: 8px 0 8px 4px !important;
          }
          .kp-totals-wrap {
            justify-content: stretch !important;
          }
          .kp-totals {
            min-width: unset !important;
            width: 100% !important;
          }
          .kp-deposit-value {
            font-size: 18px !important;
          }
          .kp-bank-section {
            margin: 0 12px 20px !important;
            padding: 16px !important;
          }
          .kp-bank-grid {
            flex-direction: column !important;
          }
          .kp-bank-card {
            min-width: unset !important;
            width: 100% !important;
          }
          .kp-bank-actions {
            flex-direction: column !important;
          }
          .kp-btn-copy,
          .kp-btn-pay {
            padding: 14px !important;
            font-size: 15px !important;
          }
          .kp-terms {
            margin: 0 12px 20px !important;
            padding: 16px !important;
          }
        }

        @media (max-width: 380px) {
          .kp-container {
            padding: 8px 4px !important;
          }
          .kp-header {
            padding: 16px 12px 12px !important;
          }
          .kp-body {
            padding: 12px !important;
          }
          .kp-table {
            font-size: 11px !important;
          }
          .kp-table th,
          .kp-table td {
            padding: 6px 3px !important;
          }
          .kp-header-number {
            font-size: 18px !important;
          }
        }
      `}</style>

      <div className="print-only inv-print">
        <InvoiceDocument data={data} template={invoice.template} color={color} />
      </div>

      <div ref={printRef} className="kp-wrap no-print">
        <div className="kp-container">
          <div className="print-hide kp-print-btn-wrap">
            <button onClick={handlePrint} className="kp-print-btn">
              <Printer style={{ width: "14px", height: "14px" }} />
              Print / PDF
            </button>
          </div>

          <div style={{ borderRadius: 16, overflow: "hidden", marginBottom: 16 }}>
            <InvoiceDocument data={data} template={invoice.template} color={color} />
          </div>

          <PaymentPanel {...payments} />

          <div className="kp-footer">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <span>Powered by</span>
            <KredoMark className="h-3.5 w-auto" />
            <KredoWordmark className="h-2.5 w-auto" />
          </div>
          </div>
        </div>
      </div>
    </>
  )
}
