"use client"

import { Suspense, useEffect, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { IconPlus } from "@tabler/icons-react"

import { columns } from "./columns"
import { DataTable } from "./data-table"
import {
  CustomerInvoiceFilterProvider,
  customerInvoiceFilterParams,
} from "@/components/customer-invoices/customer-invoice-filter-provider"
import { useEntityHub } from "@/components/entities/entity-hub"
import { ListModeTabs, ListPivot, useListMode, type ListMode } from "@/components/pivot/list-pivot"
import { Button } from "@/components/ui/button"
import ErrorPage from "@/components/error-page"
import TableSkeleton from "@/components/loading/table-skeleton"
import { DashboardPage, DashboardPageCard, DashboardPageHeader } from "@/components/layout/dashboard-page"
import { useCustomerInvoicesPage } from "@/hooks/use-customer-invoices"
import { usePermissions } from "@/hooks/use-permissions"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import { customerInvoiceKeys } from "@/lib/query-keys"
import type { CustomerInvoice } from "@/lib/types/customer-invoice"
import { customerInvoiceService } from "@/services/customer-invoice.service"
import { CUSTOMER_INVOICE_PIVOT_FIELDS, CUSTOMER_INVOICE_PIVOT_PRESETS } from "./pivot-fields"

/** Every invoice as a paged, filterable table. */
function InvoicesTable({ state, mode }: { state: ReturnType<typeof usePersistedTableState>; mode: ListMode }) {
  const { applied, page, pageSize, setApplied, setPage, setPageSize, isRestored } = state
  const hub = useEntityHub()
  const params = useMemo(() => ({ page, pageSize, ...customerInvoiceFilterParams(applied) }), [page, pageSize, applied])
  const { data, isLoading, error } = useCustomerInvoicesPage(params, isRestored && mode === "table")
  const pagination = data?.pagination ?? { page, pageSize, total: 0, totalPages: 1 }

  if (mode === "pivot") {
    if (!isRestored) return <TableSkeleton />
    // Search + column filters only: the pivot loads every matching invoice, so paging and sort don't apply.
    const filters = { search: params.search, columns: params.columns }
    const activeFilters = (filters.search ? 1 : 0) + Object.keys(filters.columns ?? {}).length
    return (
      <ListPivot<CustomerInvoice>
        noun="customer invoices"
        queryKey={[...customerInvoiceKeys.lists(), "pivot", filters]}
        fetchPage={(page, size) => customerInvoiceService.getAll({ ...filters, page, pageSize: size })}
        activeFilters={activeFilters}
        fields={CUSTOMER_INVOICE_PIVOT_FIELDS}
        storageKey="customer-invoices"
        presets={CUSTOMER_INVOICE_PIVOT_PRESETS}
        getRowLabel={(r) => r.customerInvoiceNumber}
        onOpenRecord={(r) => hub.openView("customerInvoice", r.id, r.customerInvoiceNumber)}
      />
    )
  }

  if (error) return <ErrorPage message={error.message} />
  if (!isRestored || isLoading) return <TableSkeleton />

  return (
    <CustomerInvoiceFilterProvider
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
    </CustomerInvoiceFilterProvider>
  )
}

function CustomerInvoicesContent() {
  const router = useRouter()
  const { can, canPick } = usePermissions()
  const state = usePersistedTableState("customer-invoices")
  const [mode, setMode] = useListMode()
  const hub = useEntityHub()

  // Old split-view links (`?invoice=<id>`) now open the invoice's own page.
  const linkedInvoice = useSearchParams().get("invoice")
  useEffect(() => {
    if (linkedInvoice) router.replace(`/dashboard/customer-invoices/${linkedInvoice}`)
  }, [linkedInvoice, router])

  return (
    <DashboardPage>
      <DashboardPageHeader
        className="mb-5 lg:mb-6"
        title="Customer Invoices"
        description="Bills for each sales job's charges, and what customers still owe."
        action={
          /* Picking the job to bill needs the sales list. */
          can("CUSTOMER_INVOICE", "create") && canPick("SALES") ? (
            <Button onClick={() => hub.create("customerInvoice")}>
              <IconPlus className="size-4" />
              New invoice
            </Button>
          ) : null
        }
      />
      <ListModeTabs mode={mode} onChange={setMode} label="Customer invoices view" />
      <DashboardPageCard>
        <InvoicesTable state={state} mode={mode} />
      </DashboardPageCard>
    </DashboardPage>
  )
}

export default function CustomerInvoicesPage() {
  return (
    <Suspense fallback={null}>
      <CustomerInvoicesContent />
    </Suspense>
  )
}
