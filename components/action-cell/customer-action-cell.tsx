"use client"

import Link from "next/link"
import { Row } from "@tanstack/react-table"
import { IconArrowUpRight, IconCopy, IconPencil, IconTrash } from "@tabler/icons-react"

import type { Customer } from "@/app/dashboard/customers/columns"
import { RowActions } from "@/components/row-actions/row-actions"
import { Button } from "@/components/ui/button"
import { useDeleteCustomer } from "@/hooks/use-customers"
import { usePermissions } from "@/hooks/use-permissions"

export default function CustomerActionCell({ row }: { row: Pick<Row<Customer>, "original"> }) {
  const { can } = usePermissions()
  const deleteCustomer = useDeleteCustomer()

  const customer = row.original
  const id = customer.id ?? ""
  const href = `/dashboard/customers/${id}`

  return (
    <RowActions
      name={customer.customerName}
      view={{ type: "customer", id }}
      primary={
        can("CUSTOMER", "edit") ? (
          <Button variant="ghost" size="icon" asChild title="Edit" className="text-muted-foreground hover:text-foreground">
            <Link href={href} aria-label={`Edit customer ${customer.customerName}`}>
              <IconPencil />
            </Link>
          </Button>
        ) : null
      }
      menu={[
        [
          { label: "Open full page", icon: <IconArrowUpRight />, href },
          { label: "Copy customer code", icon: <IconCopy />, copy: customer.customerCode },
        ],
        [
          can("CUSTOMER", "delete") && {
            label: "Delete customer",
            icon: <IconTrash />,
            tone: "danger",
            confirm: {
              title: "Delete customer",
              description: `Delete customer ${customer.customerName}? This cannot be undone.`,
              onConfirm: () => deleteCustomer.mutateAsync(id),
            },
          },
        ],
      ]}
    />
  )
}
