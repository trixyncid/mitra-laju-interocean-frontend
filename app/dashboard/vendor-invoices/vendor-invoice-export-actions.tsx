"use client"

import { useState } from "react"
import { IconChevronDown, IconFileSpreadsheet } from "@tabler/icons-react"

import { ExportPaidDialog } from "@/app/dashboard/vendor-invoices/export-paid-dialog"
import { ExportPph23Dialog } from "@/app/dashboard/vendor-invoices/export-pph23-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { usePermissions } from "@/hooks/use-permissions"

/** One "Export" menu for the two finance reports. */
export function VendorInvoiceExportActions() {
  const { can } = usePermissions()
  const [report, setReport] = useState<"paid" | "pph23" | null>(null)
  if (!can("VENDOR_INVOICE", "export")) return null
  const close = (open: boolean) => !open && setReport(null)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" className="gap-2">
            <IconFileSpreadsheet className="size-4" />
            Export
            <IconChevronDown className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setReport("paid")}>Paid invoice report</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setReport("pph23")}>PPh 23 report</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ExportPaidDialog open={report === "paid"} onOpenChange={close} />
      <ExportPph23Dialog open={report === "pph23"} onOpenChange={close} />
    </>
  )
}
