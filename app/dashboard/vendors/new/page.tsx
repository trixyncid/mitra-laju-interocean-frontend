"use client"

import { BackLink } from "@/components/layout/back-link"

import VendorForm from "@/components/forms/vendor-form"
import {
  DashboardPage,
  DashboardPageCard,
  DashboardPageHeader,
} from "@/components/layout/dashboard-page"
import { PermissionGate } from "@/components/permission-gate"

export default function NewVendorPage() {
  return (
    <PermissionGate module="VENDOR" action="create">
      <DashboardPage atmosphere>
        <BackLink href="/dashboard/vendors">Back to vendors</BackLink>
        <DashboardPageHeader
          title="New vendor"
          description="After you save, you can add their offices and contacts."
        />
        <DashboardPageCard className="max-w-3xl">
          <VendorForm mode="create" />
        </DashboardPageCard>
      </DashboardPage>
    </PermissionGate>
  )
}
