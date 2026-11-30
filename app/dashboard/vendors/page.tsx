"use client"

import { Suspense, useMemo } from "react"
import Link from "next/link"
import { IconPlus } from "@tabler/icons-react"

import { columns } from "./columns"
import { DataTable } from "./data-table"
import { useVendors } from "@/hooks/use-vendors"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import TableSkeleton from "@/components/loading/table-skeleton"
import ErrorPage from "@/components/error-page"
import { Button } from "@/components/ui/button"
import {
  DashboardPage,
  DashboardPageCard,
  DashboardPageHeader,
} from "@/components/layout/dashboard-page"
import { ActionGate } from "@/components/write-gates"
import { ListModeTabs, ListPivot, useListMode } from "@/components/pivot/list-pivot"
import { useEntityHub } from "@/components/entities/entity-hub"
import { vendorKeys } from "@/lib/query-keys"
import { vendorsService } from "@/services/vendors.service"
import { VENDOR_PIVOT_FIELDS, VENDOR_PIVOT_PRESETS } from "./pivot-fields"
import type { Vendor } from "./columns"
import { VendorFilterProvider, vendorFilterParams } from "@/components/vendors/vendor-filter-provider"

function VendorsContent() {
  const [mode, setMode] = useListMode()
  const hub = useEntityHub()
  const {
    applied,
    page,
    pageSize,
    setApplied,
    setPage,
    setPageSize,
    isRestored,
  } = usePersistedTableState("vendors")

  const params = useMemo(
    () => ({ page, pageSize, ...vendorFilterParams(applied) }),
    [page, pageSize, applied]
  )
  const { data, isLoading, error } = useVendors(params, isRestored && mode === "table")
  // Pivot: every row matching the table's search and column filters (sort doesn't matter).
  const pivotFilters = useMemo(() => {
    const { search, status, shipmentType, columns } = vendorFilterParams(applied)
    return { search, status, shipmentType, columns }
  }, [applied])
  const activeFilters = (applied.search ? 1 : 0) + Object.keys(pivotFilters.columns ?? {}).length
  const vendors = data?.items ?? []
  const pagination = data?.pagination ?? { page, pageSize, total: 0, totalPages: 1 }

  if (error) return <ErrorPage />

  return (
    <DashboardPage atmosphere>
      <DashboardPageHeader
        title="Vendors"
        description="The shipping lines, truckers and agents you work with."
        action={
          <ActionGate module="VENDOR" action="create">
            <Button asChild>
              <Link href="/dashboard/vendors/new">
                <IconPlus className="size-4" />
                New vendor
              </Link>
            </Button>
          </ActionGate>
        }
      />

      <ListModeTabs mode={mode} onChange={setMode} label="Vendors view" />
      <VendorFilterProvider
        applied={applied}
        onChange={({ columns: nextColumns, sort }) => setApplied({ ...applied, columns: nextColumns, sort })}
      >
        <DashboardPageCard>
          {mode === "pivot" && isRestored ? (
            <ListPivot<Vendor>
              noun="vendors"
              queryKey={[...vendorKeys.lists(), "pivot", pivotFilters]}
              fetchPage={(page, size) => vendorsService.getAll({ ...pivotFilters, page, pageSize: size })}
              activeFilters={activeFilters}
              fields={VENDOR_PIVOT_FIELDS}
              storageKey="vendors"
              presets={VENDOR_PIVOT_PRESETS}
              getRowLabel={(row) => row.vendorName}
              onOpenRecord={(row) => row.id && hub.openView("vendor", row.id, row.vendorName)}
            />
          ) : !isRestored || isLoading ? (
            <TableSkeleton />
          ) : (
            <DataTable
              columns={columns}
              data={vendors}
              page={pagination.page}
              pageSize={pagination.pageSize}
              totalPages={pagination.totalPages}
              totalRows={pagination.total}
              applied={applied}
              onApply={setApplied}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          )}
        </DashboardPageCard>
      </VendorFilterProvider>
    </DashboardPage>
  )
}

export default function VendorMasterDataPage() {
  return (
    <Suspense fallback={null}>
      <VendorsContent />
    </Suspense>
  )
}
