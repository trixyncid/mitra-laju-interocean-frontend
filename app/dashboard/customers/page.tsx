"use client"

import { Suspense, useMemo } from "react"
import Link from "next/link"
import { IconPlus } from "@tabler/icons-react"

import { DataTable } from "./data-table"
import { columns } from "./columns"
import { useCustomers } from "@/hooks/use-customers"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import TableSkeleton from "@/components/loading/table-skeleton"
import ErrorPage from "@/components/error-page"
import { CustomerFilterProvider, customerFilterParams } from "@/components/customers/customer-filter-provider"
import { Button } from "@/components/ui/button"
import {
  DashboardPage,
  DashboardPageCard,
  DashboardPageHeader,
} from "@/components/layout/dashboard-page"
import { ActionGate } from "@/components/write-gates"
import { ListModeTabs, ListPivot, useListMode } from "@/components/pivot/list-pivot"
import { useEntityHub } from "@/components/entities/entity-hub"
import { customerKeys } from "@/lib/query-keys"
import { customersService } from "@/services/customers.service"
import { CUSTOMER_PIVOT_FIELDS, CUSTOMER_PIVOT_PRESETS } from "./pivot-fields"
import type { Customer } from "./columns"

function CustomersContent() {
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
  } = usePersistedTableState("customers")

  const params = useMemo(
    () => ({ page, pageSize, ...customerFilterParams(applied) }),
    [page, pageSize, applied]
  )
  const { data, isLoading, error } = useCustomers(params, isRestored && mode === "table")
  // Pivot: every row matching the table's search and column filters (sort doesn't matter).
  const pivotFilters = useMemo(() => {
    const { search, status, shipmentType, columns } = customerFilterParams(applied)
    return { search, status, shipmentType, columns }
  }, [applied])
  const activeFilters = (applied.search ? 1 : 0) + Object.keys(pivotFilters.columns ?? {}).length
  const customers = data?.items ?? []
  const pagination = data?.pagination ?? { page, pageSize, total: 0, totalPages: 1 }

  if (error) return <ErrorPage message={error.message} />

  return (
    <DashboardPage atmosphere>
      <DashboardPageHeader
        title="Customers"
        description="Every company you ship for. Open a customer to see their shippers, places and shipments."
        action={
          <ActionGate module="CUSTOMER" action="create">
            <Button asChild>
              <Link href="/dashboard/customers/new">
                <IconPlus className="size-4" />
                New customer
              </Link>
            </Button>
          </ActionGate>
        }
      />

      <ListModeTabs mode={mode} onChange={setMode} label="Customers view" />
      <CustomerFilterProvider
        applied={applied}
        onChange={({ columns: nextColumns, sort }) => setApplied({ ...applied, columns: nextColumns, sort })}
      >
        <DashboardPageCard>
          {mode === "pivot" && isRestored ? (
            <ListPivot<Customer>
              noun="customers"
              queryKey={[...customerKeys.lists(), "pivot", pivotFilters]}
              fetchPage={(page, size) => customersService.getAll({ ...pivotFilters, page, pageSize: size })}
              activeFilters={activeFilters}
              fields={CUSTOMER_PIVOT_FIELDS}
              storageKey="customers"
              presets={CUSTOMER_PIVOT_PRESETS}
              getRowLabel={(row) => row.customerName}
              onOpenRecord={(row) => row.id && hub.openView("customer", row.id, row.customerName)}
            />
          ) : !isRestored || isLoading ? (
            <TableSkeleton />
          ) : (
            <DataTable
              columns={columns}
              data={customers}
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
      </CustomerFilterProvider>
    </DashboardPage>
  )
}

export default function CustomerMasterDataPage() {
  return (
    <Suspense fallback={null}>
      <CustomersContent />
    </Suspense>
  )
}
