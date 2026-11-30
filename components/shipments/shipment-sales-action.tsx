"use client"

import { useRouter } from "next/navigation"
import { IconPlus, IconReceipt } from "@tabler/icons-react"

import { useOptionalEntityHub } from "@/components/entities/entity-hub"
import { RecordLink } from "@/components/record-link"
import { JobQuickAdd } from "@/components/sales/add-to-job"
import { SalesFormDialog } from "@/components/sales/sales-form-dialog"
import { Button } from "@/components/ui/button"
import { usePermissions } from "@/hooks/use-permissions"
import { ENTITIES } from "@/lib/entities"
import type { ShipmentType } from "@/lib/permissions"
import type { ShipmentDetail } from "@/lib/types/entity-details"
import type { SalesShipment } from "@/lib/types/sales"

function toSalesShipment(shipment: ShipmentDetail): SalesShipment {
  const op = shipment.shipmentOperational
  return {
    id: shipment.id,
    status: shipment.status,
    customerCodeId: shipment.customerCodeId,
    customerCode: shipment.customerCode,
    shipmentOperational: op
      ? {
          shipmentType: (op.shipmentType as ShipmentType) ?? null,
          bookingNumber: op.bookingNumber,
          blNumber: op.blNumber,
          eta: op.eta,
          portDeparture: op.portDeparture,
          portDestination: op.portDestination,
          vessel: op.vessel,
        }
      : null,
  }
}

/**
 * The shipment's sales job and what to do next with it: a link (quick view)
 * plus "Add cost" / "Add selling" on that job when it has one, otherwise a
 * button that opens the sales job form with this shipment and its customer filled in.
 */
export function ShipmentSalesAction({
  shipment,
}: {
  shipment: ShipmentDetail
}) {
  const router = useRouter()
  const hub = useOptionalEntityHub()
  const { can, canReadData } = usePermissions()
  // A new record opens in the quick view, or on its page outside the dashboard shell.
  const show = (type: "sales", id: string) =>
    hub ? hub.openView(type, id) : router.push(ENTITIES[type].href!(id))

  const sales = shipment.sales
  if (sales) {
    if (!can("SALES", "view")) {
      // "Data only" on Sales: show which job it is, without a link to the page.
      if (!canReadData("SALES")) return null
      return (
        <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-sm text-muted-foreground">
          <IconReceipt className="size-4" />
          {sales.salesNumber}
        </span>
      )
    }
    return (
      <>
        <Button asChild variant="outline">
          <RecordLink module="SALES" href={`/dashboard/sales/${sales.id}`} view={{ type: "sales", id: sales.id }}>
            <IconReceipt className="size-4" />
            {sales.salesNumber}
          </RecordLink>
        </Button>
        <JobQuickAdd job={sales} className="contents" />
      </>
    )
  }

  if (!can("SALES", "create")) return null

  return (
    <SalesFormDialog
      mode="create"
      defaultShipment={toSalesShipment(shipment)}
      onSaved={(created) => show("sales", created.id)}
      trigger={
        <Button variant="outline">
          <IconPlus className="size-4" />
          New sales job
        </Button>
      }
    />
  )
}
