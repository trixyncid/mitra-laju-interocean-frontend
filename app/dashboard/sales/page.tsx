"use client"

import { Suspense, useEffect, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { IconPlus } from "@tabler/icons-react"

import { columns } from "./columns"
import { DataTable } from "./data-table"
import ErrorPage from "@/components/error-page"
import TableSkeleton from "@/components/loading/table-skeleton"
import { DashboardPage, DashboardPageCard, DashboardPageHeader } from "@/components/layout/dashboard-page"
import { PermissionGate } from "@/components/permission-gate"
import { SalesFilterProvider, salesFilterParams } from "@/components/sales/sales-filter-provider"
import { Button } from "@/components/ui/button"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import { useSalesPage } from "@/hooks/use-sales"
import { useNewParam } from "@/hooks/use-sales-new-param"
import { useEntityHub } from "@/components/entities/entity-hub"
import { ListModeTabs, ListPivot, useListMode } from "@/components/pivot/list-pivot"
import { salesKeys } from "@/lib/query-keys"
import type { Sales } from "@/lib/types/sales"
import { salesService } from "@/services/sales.service"
import { SALES_PIVOT_FIELDS, SALES_PIVOT_PRESETS } from "./pivot-fields"

/** Every job matching the table's search and column filters, as a pivot. */
function SalesPivot({ state }: { state: ReturnType<typeof usePersistedTableState> }) {
  const hub = useEntityHub()
  const filters = useMemo(() => {
    const { search, columns } = salesFilterParams(state.applied)
    return { search, columns }
  }, [state.applied])
  if (!state.isRestored) return <TableSkeleton />
  return (
    <ListPivot<Sales>
      noun="sales jobs"
      queryKey={[...salesKeys.lists(), "pivot", filters]}
      fetchPage={(page, pageSize) => salesService.getAll({ ...filters, page, pageSize })}
      activeFilters={(filters.search ? 1 : 0) + Object.keys(filters.columns ?? {}).length}
      fields={SALES_PIVOT_FIELDS}
      storageKey="sales"
      presets={SALES_PIVOT_PRESETS}
      getRowLabel={(row) => row.salesNumber}
      onOpenRecord={(row) => hub.openView("sales", row.id, row.salesNumber)}
    />
  )
}

/** Every job as a paged, filterable table. */
function SalesTable({ state }: { state: ReturnType<typeof usePersistedTableState> }) {
  const { applied, page, pageSize, setApplied, setPage, setPageSize, isRestored } = state
  const params = useMemo(() => ({ page, pageSize, ...salesFilterParams(applied) }), [page, pageSize, applied])
  const { data, isLoading, error } = useSalesPage(params, isRestored)
  const pagination = data?.pagination ?? { page, pageSize, total: 0, totalPages: 1 }

  if (error) return <ErrorPage message={error.message} />
  if (!isRestored || isLoading) return <TableSkeleton />

  return (
    <SalesFilterProvider
      applied={applied}
      onChange={({ columns: nextColumns, sort }) => setApplied({ ...applied, columns: nextColumns, sort })}
    >
      <DataTable
        columns={columns}
        data={data?.items ?? []}
        summary={data?.summary}
        page={pagination.page}
        pageSize={pagination.pageSize}
        totalPages={pagination.totalPages}
        totalRows={pagination.total}
        applied={applied}
        onApply={setApplied}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </SalesFilterProvider>
  )
}

function SalesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const state = usePersistedTableState("sales")
  const [mode, setMode] = useListMode()
  const hub = useEntityHub()
  const linked = searchParams.get("sales")
  useNewParam("sales")

  // Old split-view links (`?sales=<id>`) now open the job page.
  useEffect(() => {
    if (linked) router.replace(`/dashboard/sales/${linked}`)
  }, [linked, router])

  return (
    <DashboardPage>
      <DashboardPageHeader
        className="mb-5 lg:mb-6"
        title="Sales jobs"
        description="Each job ties a shipment (or other work) to its costs and charges, so you can see what it earned."
        action={
          <PermissionGate resource="sales" action="create" fallback={null}>
            <Button onClick={() => hub.create("sales")}>
              <IconPlus className="size-4" />
              New sales job
            </Button>
          </PermissionGate>
        }
      />
      <ListModeTabs mode={mode} onChange={setMode} label="Sales jobs view" />
      <DashboardPageCard>
        {linked ? <TableSkeleton /> : mode === "pivot" ? <SalesPivot state={state} /> : <SalesTable state={state} />}
      </DashboardPageCard>
    </DashboardPage>
  )
}

export default function SalesPage() {
  return (
    <Suspense fallback={null}>
      <SalesContent />
    </Suspense>
  )
}
