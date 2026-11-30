"use client"

import { BackLink } from "@/components/layout/back-link"

import VendorInvoiceCreateForm from "@/components/forms/vendor-invoice-create-form"
import { DashboardPage, DashboardPageHeader } from "@/components/layout/dashboard-page"
import { PermissionGate } from "@/components/permission-gate"

export default function NewVendorInvoicePage() {
  return (
    <PermissionGate resource="vendor-invoices" action="create">
      <DashboardPage atmosphere>
        <BackLink href="/dashboard/vendor-invoices">Back to vendor invoices</BackLink>
        <DashboardPageHeader
          title="New vendor invoice"
          description="Type in the vendor's invoice and its charges. The preview shows how it will look and what we have to pay."
        />
        <VendorInvoiceCreateForm />
      </DashboardPage>
    </PermissionGate>
  )
}
