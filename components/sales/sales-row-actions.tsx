"use client"

import { IconArrowUpRight, IconCalculator, IconCopy, IconTag, IconTrash } from "@tabler/icons-react"

import { useOptionalEntityHub } from "@/components/entities/entity-hub"
import { RowActions } from "@/components/row-actions/row-actions"
import { useAddToJobAccess } from "@/components/sales/add-to-job"
import { usePermissions } from "@/hooks/use-permissions"
import { useDeleteSales } from "@/hooks/use-sales"
import { shipmentReference } from "@/lib/shipment-reference"
import type { Sales } from "@/lib/types/sales"

/** Quick look, open, copy and delete for one job in the sales table. */
export function SalesRowActions({ sales }: { sales: Sales }) {
  const { can } = usePermissions()
  const remove = useDeleteSales()
  const hub = useOptionalEntityHub()
  const add = useAddToJobAccess()
  const invoiced = sales._count.customerInvoices > 0
  const lines = sales.costings.length + sales.sellings.length

  return (
    <RowActions
      name={sales.salesNumber}
      view={{ type: "sales", id: sales.id }}
      menu={[
        [
          hub && add.can("costings") && { label: "Add cost", icon: <IconCalculator />, onSelect: () => hub.addToJob(sales, "costings") },
          hub && add.can("sellings") && { label: "Add selling", icon: <IconTag />, onSelect: () => hub.addToJob(sales, "sellings") },
        ],
        [
          { label: "Open full page", icon: <IconArrowUpRight />, href: `/dashboard/sales/${sales.id}` },
        ],
        [{ label: "Copy sales number", icon: <IconCopy />, copy: sales.salesNumber }],
        [
          can("SALES", "delete") && {
            label: "Delete job",
            icon: <IconTrash />,
            tone: "danger",
            disabled: invoiced,
            hint: invoiced ? "Delete its invoices first" : undefined,
            confirm: {
              title: `Delete ${sales.salesNumber}?`,
              description: [
                "The job will be removed.",
                sales.shipment ? ` Shipment ${shipmentReference(sales.shipment)} will be free to use in another job.` : "",
                lines ? ` Its ${lines} line${lines === 1 ? "" : "s"} are kept and can join another job.` : "",
              ].join(""),
              onConfirm: () => remove.mutateAsync(sales.id),
            },
          },
        ],
      ]}
    />
  )
}
