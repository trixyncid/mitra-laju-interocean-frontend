"use client"

import { BackLink } from "@/components/layout/back-link"

import CustomerForm from "@/components/forms/customer-form"
import {
  DashboardPage,
  DashboardPageCard,
  DashboardPageHeader,
} from "@/components/layout/dashboard-page"
import { PermissionGate } from "@/components/permission-gate"

export default function NewCustomerPage() {
  return (
    <PermissionGate module="CUSTOMER" action="create">
      <DashboardPage atmosphere>
        <BackLink href="/dashboard/customers">Back to customers</BackLink>
        <DashboardPageHeader
          title="New customer"
          description="After you save, you can add their shippers, places and contacts."
        />
        <DashboardPageCard className="max-w-3xl">
          <CustomerForm mode="create" />
        </DashboardPageCard>
      </DashboardPage>
    </PermissionGate>
  )
}
