"use client"

import { InvoicePrintSheet } from "@/components/customer-invoices/invoice-print-sheet"
import { ScaledPage } from "@/components/customer-invoices/scaled-page"
import { toDetails, type CompanyForm } from "@/components/company/company-form-model"
import { DEFAULT_LOGO_SRC, invoiceCompany, printedAccounts } from "@/lib/company-letterhead"
import type { CustomerInvoice } from "@/lib/types/customer-invoice"

/** Made-up invoice content, so only our own details are real in the preview. */
const SAMPLE: CustomerInvoice = {
  id: "sample",
  salesId: "sample",
  customerInvoiceNumber: "SAMPLE/12/2026",
  customerInvoiceType: "INVOICE",
  customerInvoiceDate: new Date().toISOString(),
  customerInvoiceStatus: "UNPAID",
  paymentDate: null,
  taxInvoice: null,
  taxInvoiceDate: null,
  remarks: null,
  sales: {
    id: "sample",
    salesNumber: "SAMPLE/12/2026",
    salesType: "SHIPMENT",
    customer: { id: "sample", customerName: "PT Contoh Pelanggan", customerCode: "CONTOH" },
    shipment: {
      id: "sample",
      customerCode: null,
      shipmentOperational: { bookingNumber: "BKG0001", blNumber: "BL0001", vessel: { vesselName: "SAMPLE VESSEL", voyageNumber: "001N" } },
    },
  },
  sellings: [
    { id: "1", sellingDescription: "Ocean freight 1 × 40′ HC", quantity: 1, price: 18_500_000, currencyPrice: 1, vatPercentage: 1.1, pph23Percentage: 0 },
    { id: "2", sellingDescription: "Terminal handling charge", quantity: 1, price: 2_750_000, currencyPrice: 1, vatPercentage: 11, pph23Percentage: 0 },
    { id: "3", sellingDescription: "Document fee", quantity: 1, price: 500_000, currencyPrice: 1, vatPercentage: 11, pph23Percentage: 0 },
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

/** A sample invoice with the details as typed, updating on every keystroke. */
export function CompanyPreview({ form, logoUrl }: { form: CompanyForm; logoUrl: string | null }) {
  const details = toDetails(form)
  const company = {
    ...invoiceCompany(undefined, {
      ...details,
      name: details.name || "Company name",
      bankAccounts: printedAccounts(details.bankAccounts),
      takenAt: "",
    }),
    logoSrc: logoUrl ?? DEFAULT_LOGO_SRC,
  }
  return (
    <ScaledPage>
      <InvoicePrintSheet
        invoice={SAMPLE}
        lines={SAMPLE.sellings}
        billTo={{ name: "PT Contoh Pelanggan", code: "CONTOH", addressLines: ["Jl. Contoh No. 1", "Jakarta 10110"] }}
        letterhead
        company={company}
      />
    </ScaledPage>
  )
}
