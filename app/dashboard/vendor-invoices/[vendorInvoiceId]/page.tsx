"use client"

import { use } from "react"
import { BackLink } from "@/components/layout/back-link"
import { useRouter } from "next/navigation"

import { DashboardPage } from "@/components/layout/dashboard-page"
import { VendorInvoicePanel } from "@/components/vendor-invoices/vendor-invoice-panel"

export default function VendorInvoiceDetailPage({
  params,
}: {
  params: Promise<{ vendorInvoiceId: string }>
}) {
  const { vendorInvoiceId } = use(params)
  const router = useRouter()

  return (
    <DashboardPage>
      <div className="mb-4">
        <BackLink href="/dashboard/vendor-invoices">Back to vendor invoices</BackLink>
      </div>
      <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl surface">
        <VendorInvoicePanel
          vendorInvoiceId={vendorInvoiceId}
          showOpenFullPage={false}
          onDeleted={() => router.push("/dashboard/vendor-invoices")}
        />
      </div>
    </DashboardPage>
  )
}
