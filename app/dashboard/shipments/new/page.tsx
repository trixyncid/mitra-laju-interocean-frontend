"use client"

import { Suspense } from "react"
import { BackLink } from "@/components/layout/back-link"
import { useSearchParams } from "next/navigation"

import ShipmentCreateForm from "@/components/forms/shipment-create-form"
import { DashboardPage, DashboardPageHeader } from "@/components/layout/dashboard-page"
import { PermissionGate } from "@/components/permission-gate"

/** `?vesselId=` (from a voyage's Quick Add) preselects the vessel. */
function NewShipmentForm() {
  const vesselId = useSearchParams().get("vesselId") ?? undefined
  return <ShipmentCreateForm key={vesselId ?? "none"} initialVesselId={vesselId} />
}

export default function NewShipmentPage() {
  return (
    <PermissionGate resource="shipments" action="create">
      <DashboardPage atmosphere>
        <BackLink href="/dashboard/shipments">Back to shipments</BackLink>
        <DashboardPageHeader
          title="New shipment"
          description="Four short steps. The booking card fills in as you type, so you can check everything before you save."
        />
        <Suspense fallback={null}>
          <NewShipmentForm />
        </Suspense>
      </DashboardPage>
    </PermissionGate>
  )
}
