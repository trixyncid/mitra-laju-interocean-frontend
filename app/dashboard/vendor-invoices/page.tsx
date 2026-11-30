"use client"

import { Suspense, useEffect, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { IconPlus } from "@tabler/icons-react"

import { columns } from "./columns"
import { DataTable } from "./data-table"
import { breakdownColumns } from "./breakdown-columns"
import { BreakdownDataTable } from "./breakdown-data-table"
import { VendorInvoiceExportActions } from "./vendor-invoice-export-actions"
import {
  columnValues,
  INVOICE_FILTER_FIELDS,
  LINE_FILTER_FIELDS,
  VENDOR_INVOICE_SORT_LABELS,
} from "./column-filter-fields"
import { ColumnFilterProvider } from "@/components/column-filter/column-filter"
import { vendorInvoiceKeys } from "@/lib/query-keys"
import { vendorInvoiceService } from "@/services/vendor-invoice.service"
import {
  useVendorInvoiceBreakdowns,
  useVendorInvoices,
} from "@/hooks/use-vendor-invoices"
import { usePersistedChoice } from "@/hooks/use-persisted-choice"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import TableSkeleton from "@/components/loading/table-skeleton"
import ErrorPage from "@/components/error-page"
import {
  DashboardPage,
  DashboardPageCard,
  DashboardPageHeader,
} from "@/components/layout/dashboard-page"
import { PermissionGate } from "@/components/permission-gate"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { glassTabsTrigger } from "@/lib/design"
import { useEntityHub } from "@/components/entities/entity-hub"
import { ListModeTabs, ListPivot, useListMode, type ListMode } from "@/components/pivot/list-pivot"
import type { VendorInvoice } from "./columns"
import type { VendorInvoiceBreakdownListItem } from "@/services/vendor-invoice.service"
import {
  VENDOR_CHARGE_PIVOT_FIELDS,
  VENDOR_CHARGE_PIVOT_PRESETS,
  VENDOR_INVOICE_PIVOT_FIELDS,
  VENDOR_INVOICE_PIVOT_PRESETS,
} from "./pivot-fields"

/** Search + column filters only (the pivot loads every row, so paging and sort don't apply). */
function pivotFilters(params: { search?: string; columns?: Record<string, string[]> }) {
  const activeFilters = (params.search ? 1 : 0) + Object.keys(params.columns ?? {}).length
  return { filters: { search: params.search, columns: params.columns }, activeFilters }
}

const invoiceLabel = (number: string, vendor?: string | null) => (vendor ? `${number} · ${vendor}` : number)

function InvoicesTable({
  state,
  mode,
}: {
  state: ReturnType<typeof usePersistedTableState>
  mode: ListMode
}) {
  const hub = useEntityHub()
  const { applied, page, pageSize, setApplied, setPage, setPageSize, isRestored } = state
  const params = useMemo(
    () => ({
      page,
      pageSize,
      search: applied.search || undefined,
      columns: columnValues(applied.columns, INVOICE_FILTER_FIELDS),
      sortBy: applied.sort?.by,
      sortDir: applied.sort?.dir,
    }),
    [page, pageSize, applied]
  )
  const facetParams = useMemo(() => ({ search: params.search, columns: params.columns }), [params.search, params.columns])
  const { data, isLoading, error } = useVendorInvoices(params, isRestored && mode === "table")
  const pagination = data?.pagination ?? { page, pageSize, total: 0, totalPages: 1 }

  if (mode === "pivot") {
    if (!isRestored) return <TableSkeleton />
    const { filters, activeFilters } = pivotFilters(facetParams)
    return (
      <ListPivot<VendorInvoice>
        noun="vendor invoices"
        queryKey={[...vendorInvoiceKeys.lists(), "pivot", filters]}
        fetchPage={(page, size) => vendorInvoiceService.getAll({ ...filters, page, pageSize: size })}
        activeFilters={activeFilters}
        fields={VENDOR_INVOICE_PIVOT_FIELDS}
        storageKey="vendorInvoices.invoices"
        presets={VENDOR_INVOICE_PIVOT_PRESETS}
        getRowLabel={(r) => invoiceLabel(r.vendorInvoiceNumber, r.vendor?.vendorName)}
        onOpenRecord={(r) => hub.openView("vendorInvoice", r.id, invoiceLabel(r.vendorInvoiceNumber, r.vendor?.vendorName))}
      />
    )
  }

  if (error) return <ErrorPage message={error.message} />

  return !isRestored || isLoading ? (
    <TableSkeleton />
  ) : (
    <ColumnFilterProvider
      columns={applied.columns}
      sort={applied.sort}
      fields={INVOICE_FILTER_FIELDS}
      sortLabels={VENDOR_INVOICE_SORT_LABELS}
      onChange={({ columns: nextColumns, sort }) => setApplied({ ...applied, columns: nextColumns, sort })}
      facetKey={[...vendorInvoiceKeys.all, "facets", "invoices", facetParams]}
      fetchFacets={(field) => vendorInvoiceService.getFacets("invoices", field, facetParams)}
    >
      <DataTable
        columns={columns}
        data={data?.items ?? []}
        page={pagination.page}
        pageSize={pagination.pageSize}
        totalPages={pagination.totalPages}
        totalRows={pagination.total}
        applied={applied}
        onApply={setApplied}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </ColumnFilterProvider>
  )
}

function LinesTable({ mode }: { mode: ListMode }) {
  const hub = useEntityHub()
  const { applied, page, pageSize, setApplied, setPage, setPageSize, isRestored } =
    usePersistedTableState("vendorInvoices.breakdowns")
  const params = useMemo(
    () => ({
      page,
      pageSize,
      search: applied.search || undefined,
      columns: columnValues(applied.columns, LINE_FILTER_FIELDS),
      sortBy: applied.sort?.by,
      sortDir: applied.sort?.dir,
    }),
    [page, pageSize, applied]
  )
  const facetParams = useMemo(() => ({ search: params.search, columns: params.columns }), [params.search, params.columns])
  const { data, isLoading, error } = useVendorInvoiceBreakdowns(params, isRestored && mode === "table")
  const pagination = data?.pagination ?? { page, pageSize, total: 0, totalPages: 1 }

  if (mode === "pivot") {
    if (!isRestored) return <TableSkeleton />
    const { filters, activeFilters } = pivotFilters(facetParams)
    const label = (r: VendorInvoiceBreakdownListItem) => `${r.productDescription} · ${r.vendorInvoice.vendorInvoiceNumber}`
    return (
      <ListPivot<VendorInvoiceBreakdownListItem>
        noun="vendor charges"
        queryKey={[...vendorInvoiceKeys.breakdownLists(), "pivot", filters]}
        fetchPage={(page, size) => vendorInvoiceService.getBreakdowns({ ...filters, page, pageSize: size })}
        activeFilters={activeFilters}
        fields={VENDOR_CHARGE_PIVOT_FIELDS}
        storageKey="vendorInvoices.breakdowns"
        presets={VENDOR_CHARGE_PIVOT_PRESETS}
        getRowLabel={label}
        // A charge has no view of its own: open the invoice it belongs to.
        onOpenRecord={(r) =>
          hub.openView("vendorInvoice", r.vendorInvoiceId, invoiceLabel(r.vendorInvoice.vendorInvoiceNumber, r.vendorInvoice.vendor?.vendorName))
        }
      />
    )
  }

  if (error) return <ErrorPage message={error.message} />

  return !isRestored || isLoading ? (
    <TableSkeleton />
  ) : (
    <ColumnFilterProvider
      columns={applied.columns}
      sort={applied.sort}
      fields={LINE_FILTER_FIELDS}
      sortLabels={VENDOR_INVOICE_SORT_LABELS}
      onChange={({ columns: nextColumns, sort }) => setApplied({ ...applied, columns: nextColumns, sort })}
      facetKey={[...vendorInvoiceKeys.all, "facets", "lines", facetParams]}
      fetchFacets={(field) => vendorInvoiceService.getFacets("lines", field, facetParams)}
    >
      <BreakdownDataTable
        columns={breakdownColumns}
        data={data?.items ?? []}
        page={pagination.page}
        pageSize={pagination.pageSize}
        totalPages={pagination.totalPages}
        totalRows={pagination.total}
        applied={applied}
        onApply={setApplied}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </ColumnFilterProvider>
  )
}

type ViewMode = "invoices" | "lines"

function VendorInvoicesContent() {
  const router = useRouter()
  // Old split-view links (`?invoice=<id>`) now open the invoice's own page.
  const linkedInvoice = useSearchParams().get("invoice")
  useEffect(() => {
    if (linkedInvoice) router.replace(`/dashboard/vendor-invoices/${linkedInvoice}`)
  }, [linkedInvoice, router])

  const invoiceState = usePersistedTableState("vendorInvoices.invoices")
  const [mode, setMode] = useListMode()
  const hub = useEntityHub()
  const [view, setView] = usePersistedChoice<ViewMode>(
    "mli:vendor-invoices:view",
    ["invoices", "lines"],
    "invoices"
  )

  return (
    <DashboardPage>
      <DashboardPageHeader
        className="mb-5 lg:mb-6"
        title="Vendor Invoices"
        description="Each invoice from a vendor, broken down into the charges it contains."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <VendorInvoiceExportActions />
            <PermissionGate resource="vendor-invoices" action="create" fallback={null}>
              <Button onClick={() => hub.create("vendorInvoice")}>
                <IconPlus className="size-4" />
                New vendor invoice
              </Button>
            </PermissionGate>
          </div>
        }
      />

      <ListModeTabs mode={mode} onChange={setMode} label="Vendor invoices view" />
      <DashboardPageCard>
        <Tabs value={view} onValueChange={(next) => setView(next as ViewMode)} className="gap-4">
          <TabsList className="h-10 w-fit">
            <TabsTrigger value="invoices" className={glassTabsTrigger}>Invoices</TabsTrigger>
            <TabsTrigger value="lines" className={glassTabsTrigger}>All charges</TabsTrigger>
          </TabsList>
          <TabsContent value="invoices">
            <InvoicesTable state={invoiceState} mode={mode} />
          </TabsContent>
          <TabsContent value="lines">
            <LinesTable mode={mode} />
          </TabsContent>
        </Tabs>
      </DashboardPageCard>
    </DashboardPage>
  )
}

export default function VendorInvoicePage() {
  return (
    <Suspense fallback={null}>
      <VendorInvoicesContent />
    </Suspense>
  )
}
