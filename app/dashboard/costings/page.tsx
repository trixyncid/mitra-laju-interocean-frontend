"use client"

import { Suspense, useEffect, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { IconPlus } from "@tabler/icons-react"

import { COSTING_FILTER_FIELDS } from "@/app/dashboard/costings/column-filter-fields"
import { columnValues } from "@/components/column-filter/types"
import TableSkeleton from "@/components/loading/table-skeleton"
import { CostingTable } from "@/components/costings/costing-table"
import { useEntityHub } from "@/components/entities/entity-hub"
import { DashboardPage, DashboardPageCard, DashboardPageHeader } from "@/components/layout/dashboard-page"
import { ListModeTabs, ListPivot, useListMode } from "@/components/pivot/list-pivot"
import { Button } from "@/components/ui/button"
import { CostingWriteGate } from "@/components/write-gates"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import { useNewParam } from "@/hooks/use-sales-new-param"
import { costingKeys } from "@/lib/query-keys"
import { costingLabel, type Costing } from "@/lib/types/costing"
import { costingService } from "@/services/costing.service"
import { COSTING_PIVOT_FIELDS, COSTING_PIVOT_PRESETS } from "./pivot-fields"

function CostingsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const hub = useEntityHub()
  const [mode, setMode] = useListMode()
  const { applied, setApplied, page, pageSize, setPage, setPageSize, isRestored } = usePersistedTableState("costings")
  const linked = searchParams.get("costing")
  useNewParam("costing")

  // Old split-view links (`?costing=<id>`) now open the line's own page.
  useEffect(() => {
    if (linked) router.replace(`/dashboard/costings/${linked}`)
  }, [linked, router])

  // Pivot: every line matching the table's search and column filters.
  const pivotFilters = useMemo(
    () => ({ search: applied.search || undefined, columns: columnValues(applied.columns, COSTING_FILTER_FIELDS) }),
    [applied]
  )

  return (
    <DashboardPage>
      <DashboardPageHeader
        className="mb-5 lg:mb-6"
        title="Costing"
        description="Every cost you expect from a vendor, across all jobs. Costs are usually added from a sales job."
        action={
          <CostingWriteGate action="create">
            <Button onClick={() => hub.create("costing")}>
              <IconPlus className="size-4" />
              New costing
            </Button>
          </CostingWriteGate>
        }
      />
      <ListModeTabs mode={mode} onChange={setMode} label="Costing view" />
      {!isRestored || linked ? (
        <TableSkeleton />
      ) : (
        <DashboardPageCard>
          {mode === "pivot" ? (
            <ListPivot<Costing>
              noun="costing lines"
              queryKey={[...costingKeys.lists(), "pivot", pivotFilters]}
              fetchPage={(page, size) => costingService.getAll({ ...pivotFilters, page, pageSize: size })}
              activeFilters={(pivotFilters.search ? 1 : 0) + Object.keys(pivotFilters.columns ?? {}).length}
              fields={COSTING_PIVOT_FIELDS}
              storageKey="costings"
              presets={COSTING_PIVOT_PRESETS}
              getRowLabel={(row) => `${costingLabel(row)} · ${row.vendor.vendorName}`}
              onOpenRecord={(row) => hub.openView("costing", row.id, costingLabel(row))}
            />
          ) : (
            <CostingTable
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

export default function CostingsPage() {
  return (
    <Suspense fallback={null}>
      <CostingsContent />
    </Suspense>
  )
}
