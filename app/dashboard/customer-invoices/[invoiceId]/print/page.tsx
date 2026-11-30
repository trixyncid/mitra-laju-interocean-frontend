"use client"

import { use, useEffect, useState } from "react"
import { IconPrinter } from "@tabler/icons-react"
import { BackLink } from "@/components/layout/back-link"

import { formatIdr } from "@/components/dashboard/overview-card"
import { invoiceTotals } from "@/components/customer-invoices/invoice-format"
import { invoiceBillTo } from "@/components/customer-invoices/invoice-bill-to"
import { InvoicePrintSheet } from "@/components/customer-invoices/invoice-print-sheet"
import ErrorPage from "@/components/error-page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { useCustomerBillTo, useCustomerInvoice } from "@/hooks/use-customer-invoices"
import { useCompany } from "@/hooks/use-company"
import { invoiceCompany } from "@/lib/company-letterhead"
import { InvoiceCompanySource } from "@/components/company/invoice-company-source"

export default function CustomerInvoicePrintPage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = use(params)
  const { data: invoice, isLoading, error } = useCustomerInvoice(invoiceId)
  const customerId = invoice?.sales.customer?.id ?? ""
  const { data: customer } = useCustomerBillTo(customerId)
  const { data: company, isLoading: companyLoading } = useCompany()

  const [letterhead, setLetterhead] = useState(true)

  // The browser suggests the page title as the PDF file name.
  useEffect(() => {
    if (!invoice) return
    const previous = document.title
    document.title = `Invoice ${invoice.customerInvoiceNumber.replaceAll("/", "-")}`
    return () => {
      document.title = previous
    }
  }, [invoice])

  if (error) return <ErrorPage message={error.message} />

  if (isLoading || companyLoading || !invoice) {
    return (
      <div className="mx-auto flex w-full max-w-[var(--mli-container-max)] gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <Skeleton className="hidden h-96 w-72 rounded-2xl lg:block" />
        <Skeleton className="h-[80svh] flex-1 rounded-2xl" />
      </div>
    )
  }

  const billTo = invoiceBillTo(
    invoice.sales.customer ?? { customerName: invoice.sales.shipment?.customerCode?.customerName },
    customer
  )

  // The printout always matches the saved invoice: every charge on it, and its total.
  const lines = invoice.sellings

  return (
    <div className="mx-auto grid w-full max-w-[var(--mli-container-max)] items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:px-8 print:block print:max-w-none print:p-0">
      {/* Print setup — screen only. */}
      <aside className="space-y-4 rounded-2xl surface p-4 lg:sticky lg:top-24 print:hidden">
        <BackLink href={`/dashboard/customer-invoices/${invoice.id}`} className="mb-0">Back to invoice</BackLink>

        <h1 className="font-mono text-base font-semibold text-foreground">{invoice.customerInvoiceNumber}</h1>

        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg bg-muted/60 px-3 py-2.5">
          <span>
            <span className="block text-sm font-medium text-foreground">Print letterhead</span>
            <span className="block text-xs text-muted-foreground">
              Turn off for paper with the official letterhead already printed.
            </span>
          </span>
          <Switch checked={letterhead} onCheckedChange={setLetterhead} aria-label="Print letterhead" />
        </label>

        <InvoiceCompanySource invoice={invoice} company={company} />

        <div className="space-y-2 border-t border-border/70 pt-3">
          <p className="flex justify-between text-sm">
            <span className="text-muted-foreground">Amount due</span>
            <span className="font-semibold tabular-nums text-foreground">{formatIdr(invoiceTotals(lines).due)}</span>
          </p>
          <Button className="w-full" disabled={lines.length === 0} onClick={() => window.print()}>
            <IconPrinter className="size-4" />
            Print or save as PDF
          </Button>
          {lines.length === 0 ? (
            <p className="text-xs text-[var(--mli-on-warning-container)]">
              This invoice has no charges yet. Edit the invoice to add them.
            </p>
          ) : null}
        </div>
      </aside>

      {/* The page itself; scrolls sideways on narrow screens instead of squashing the A4 layout. */}
      <div className="min-w-0 overflow-x-auto pb-6 print:overflow-visible print:p-0">
        <InvoicePrintSheet
          invoice={invoice}
          lines={lines}
          billTo={billTo}
          letterhead={letterhead}
          company={invoiceCompany(company, invoice.companySnapshot)} />
      </div>

      <style>{`@media print { @page { size: A4; margin: 14mm; } html, body { background: #fff !important; } }`}</style>
    </div>
  )
}
