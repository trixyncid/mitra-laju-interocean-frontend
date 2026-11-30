"use client"

import { Suspense, useEffect, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { IconPlus } from "@tabler/icons-react"

import { SELLING_FILTER_FIELDS } from "@/app/dashboard/sellings/column-filter-fields"
import { columnValues } from "@/components/column-filter/types"
import { useEntityHub } from "@/components/entities/entity-hub"
import TableSkeleton from "@/components/loading/table-skeleton"
import { DashboardPage, DashboardPageCard, DashboardPageHeader } from "@/components/layout/dashboard-page"
import { PermissionGate } from "@/components/permission-gate"
import { ListModeTabs, ListPivot, useListMode } from "@/components/pivot/list-pivot"
import { SellingTable } from "@/components/sellings/selling-table"
import { Button } from "@/components/ui/button"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import { useNewParam } from "@/hooks/use-sales-new-param"
import { sellingLineKeys } from "@/lib/query-keys"
import type { Selling } from "@/lib/types/selling"
import { sellingLineService } from "@/services/selling-line.service"
import { SELLING_PIVOT_FIELDS, SELLING_PIVOT_PRESETS } from "./pivot-fields"

function SellingsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const hub = useEntityHub()
  const [mode, setMode] = useListMode()
  const { applied, setApplied, page, pageSize, setPage, setPageSize, isRestored } = usePersistedTableState("sellingLines")
  const linked = searchParams.get("selling")
  useNewParam("selling")

  // Old split-view links (`?selling=<id>`) now open the line's own page.
  useEffect(() => {
    if (linked) router.replace(`/dashboard/sellings/${linked}`)
  }, [linked, router])

  // Pivot: every line matching the table's search and column filters.
  const pivotFilters = useMemo(
    () => ({ search: applied.search || undefined, columns: columnValues(applied.columns, SELLING_FILTER_FIELDS) }),
    [applied]
  )

  return (
    <DashboardPage>
      <DashboardPageHeader
        className="mb-5 lg:mb-6"
        title="Selling"
        description="Every charge to a customer, across all jobs. Charges are usually added from a sales job."
        action={
          <PermissionGate resource="sellings" action="create" fallback={null}>
            <Button onClick={() => hub.create("selling")}>
              <IconPlus className="size-4" />
              New selling
            </Button>
          </PermissionGate>
        }
      />
      <ListModeTabs mode={mode} onChange={setMode} label="Selling view" />
      {!isRestored || linked ? (
        <TableSkeleton />
      ) : (
        <DashboardPageCard>
          {mode === "pivot" ? (
            <ListPivot<Selling>
              noun="selling lines"
              queryKey={[...sellingLineKeys.lists(), "pivot", pivotFilters]}
              fetchPage={(page, size) => sellingLineService.getAll({ ...pivotFilters, page, pageSize: size })}
              activeFilters={(pivotFilters.search ? 1 : 0) + Object.keys(pivotFilters.columns ?? {}).length}
              fields={SELLING_PIVOT_FIELDS}
              storageKey="sellings"
              presets={SELLING_PIVOT_PRESETS}
              getRowLabel={(row) => (row.sales ? `${row.sellingDescription} · ${row.sales.salesNumber}` : row.sellingDescription)}
              onOpenRecord={(row) => hub.openView("selling", row.id, row.sellingDescription)}
            />
          ) : (
            <SellingTable
              applied={applied}
              onApply={setApplied}
              page={page}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          )}
        </DashboardPageCard>
      )}
    </DashboardPage>
  )
}

export default function SellingsPage() {
  return (
    <Suspense fallback={null}>
      <SellingsContent />
    </Suspense>
  )
}
