"use client"

import Link from "next/link"
import { Row } from "@tanstack/react-table"
import { IconArrowUpRight, IconCopy, IconPencil, IconTrash } from "@tabler/icons-react"

import type { Vendor } from "@/app/dashboard/vendors/columns"
import { RowActions } from "@/components/row-actions/row-actions"
import { Button } from "@/components/ui/button"
import { useDeleteVendor } from "@/hooks/use-vendors"
import { usePermissions } from "@/hooks/use-permissions"

export default function VendorActionCell({ row }: { row: Pick<Row<Vendor>, "original"> }) {
  const { can } = usePermissions()
  const deleteVendor = useDeleteVendor()

  const vendor = row.original
  const id = vendor.id ?? ""
  const href = `/dashboard/vendors/${id}`

  return (
    <RowActions
      name={vendor.vendorName}
      view={{ type: "vendor", id }}
      primary={
        can("VENDOR", "edit") ? (
          <Button variant="ghost" size="icon" asChild title="Edit" className="text-muted-foreground hover:text-foreground">
            <Link href={href} aria-label={`Edit vendor ${vendor.vendorName}`}>
              <IconPencil />
            </Link>
          </Button>
        ) : null
      }
      menu={[
        [
          { label: "Open full page", icon: <IconArrowUpRight />, href },
          { label: "Copy vendor code", icon: <IconCopy />, copy: vendor.vendorCode },
        ],
        [
          can("VENDOR", "delete") && {
            label: "Delete vendor",
            icon: <IconTrash />,
            tone: "danger",
            confirm: {
              title: "Delete vendor",
              description: `Delete vendor ${vendor.vendorName}? This cannot be undone.`,
              onConfirm: () => deleteVendor.mutateAsync({ id }),
            },
          },
        ],
      ]}
    />
  )
}
