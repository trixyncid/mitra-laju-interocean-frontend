"use client"

import { use } from "react"
import { BackLink } from "@/components/layout/back-link"
import { useRouter } from "next/navigation"

import { CustomerInvoicePanel } from "@/components/customer-invoices/customer-invoice-panel"
import { DashboardPage } from "@/components/layout/dashboard-page"

export default function CustomerInvoiceDetailPage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = use(params)
  const router = useRouter()
  return (
    <DashboardPage>
      <div className="mb-4">
        <BackLink href="/dashboard/customer-invoices">Back to invoices</BackLink>
      </div>
      <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl surface">
        <CustomerInvoicePanel
          invoiceId={invoiceId}
          showOpenFullPage={false}
          onDeleted={() => router.push("/dashboard/customer-invoices")}
        />
      </div>
    </DashboardPage>
  )
}
