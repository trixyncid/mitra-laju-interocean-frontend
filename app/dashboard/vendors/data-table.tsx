"use client"

import { ServerEntityDataTable } from "@/components/server-entity-data-table"
import { ActiveColumnFilters } from "@/components/column-filter/column-filter"
import { VendorExportButton } from "@/components/vendors/vendor-export-button"
import type { Vendor } from "@/app/dashboard/vendors/columns"
import type { AppliedTableFilters } from "@/components/data-table-toolbar"
import { ColumnDef } from "@tanstack/react-table"

interface DataTableProps {
  columns: ColumnDef<Vendor>[]
  data: Vendor[]
  page: number
  pageSize: number
  totalPages: number
  totalRows: number
  applied: AppliedTableFilters
  onApply: (next: AppliedTableFilters) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

export function DataTable({
  columns,
  data,
  page,
  pageSize,
  totalPages,
  totalRows,
  applied,
  onApply,
  onPageChange,
  onPageSizeChange,
}: DataTableProps) {
  return (
    <ServerEntityDataTable
      columns={columns}
      data={data}
      page={page}
      pageSize={pageSize}
      totalPages={totalPages}
      totalRows={totalRows}
      applied={applied}
      onApply={onApply}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      searchPlaceholder="Search by vendor name or code..."
      extra={<VendorExportButton applied={applied} totalRows={totalRows} />}
      beforeTable={<ActiveColumnFilters />}
    />
  )
}
