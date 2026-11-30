"use client"

import {
  IconArrowUpRight,
  IconCircleCheck,
  IconCopy,
  IconRotate,
  IconTrash,
} from "@tabler/icons-react"
import type { Row } from "@tanstack/react-table"
import { toast } from "sonner"

import type { VendorInvoice } from "@/app/dashboard/vendor-invoices/columns"
import { todayDateOnly } from "@/components/customer-invoices/invoice-format"
import { RowActions } from "@/components/row-actions/row-actions"
import { usePermissions } from "@/hooks/use-permissions"
import { useDeleteVendorInvoice, useUpdateVendorInvoice } from "@/hooks/use-vendor-invoices"

export default function VendorInvoiceActionCell({ row }: { row: Pick<Row<VendorInvoice>, "original"> }) {
  const { can } = usePermissions()
  const deleteVendorInvoice = useDeleteVendorInvoice()
  const updateInvoice = useUpdateVendorInvoice()

  const invoice = row.original
  const canEdit = can("VENDOR_INVOICE", "edit")
  const canDelete = can("VENDOR_INVOICE", "delete")
  const paid = invoice.status === "PAID"
  const name = invoice.vendor?.vendorName
    ? `${invoice.vendorInvoiceNumber} · ${invoice.vendor.vendorName}`
    : invoice.vendorInvoiceNumber

  // Same rule as the panel: paying keeps an existing payment date, else today.
  const setPaid = (nextPaid: boolean) => {
    updateInvoice.mutate(
      {
        id: invoice.id,
        vendorInvoice: {
          status: nextPaid ? "PAID" : "UNPAID",
          paymentDate: nextPaid ? invoice.paymentDate?.slice(0, 10) || todayDateOnly() : null,
        },
      },
      { onSuccess: () => toast.success(nextPaid ? "Marked as paid" : "Marked as unpaid") }
    )
  }

  return (
    <RowActions
      name={name}
      view={{ type: "vendorInvoice", id: invoice.id }}
      menu={[
        [
          { label: "Open full page", icon: <IconArrowUpRight />, href: `/dashboard/vendor-invoices/${invoice.id}` },
          { label: "Copy invoice number", icon: <IconCopy />, copy: invoice.vendorInvoiceNumber },
        ],
        [
          canEdit &&
            (paid
              ? {
                  label: "Mark as unpaid",
                  icon: <IconRotate />,
                  disabled: updateInvoice.isPending,
                  onSelect: () => setPaid(false),
                }
              : {
                  label: "Mark as paid",
                  icon: <IconCircleCheck />,
                  hint: invoice.paymentDate ? undefined : "Payment date: today",
                  disabled: updateInvoice.isPending,
                  onSelect: () => setPaid(true),
                }),
        ],
        [
          canDelete && {
            label: "Delete invoice",
            icon: <IconTrash />,
            tone: "danger",
            confirm: {
              title: "Delete vendor invoice?",
              description: `This permanently removes ${invoice.vendorInvoiceNumber} and all its charges.`,
              onConfirm: () => deleteVendorInvoice.mutateAsync(invoice.id),
            },
          },
        ],
      ]}
    />
  )
}
