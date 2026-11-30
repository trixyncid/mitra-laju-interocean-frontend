"use client"

import { useMemo, type ReactNode } from "react"

import { ColumnFilterProvider } from "@/components/column-filter/column-filter"
import { columnValues, type ColumnSort, type FilterEntry } from "@/components/column-filter/types"
import type { AppliedTableFilters } from "@/components/data-table-toolbar"
import { VENDOR_FILTER_FIELDS, VENDOR_SORT_LABELS } from "@/components/vendors/vendor-filter-fields"
import { vendorKeys } from "@/lib/query-keys"
import { vendorsService, type VendorListParams } from "@/services/vendors.service"

type StatusFilter = NonNullable<VendorListParams["status"]>
type ShipmentTypeFilter = NonNullable<VendorListParams["shipmentType"]>

/** Search, the column filters and the sort, as request params (no paging). */
export function vendorFilterParams(applied: AppliedTableFilters) {
  return {
    search: applied.search || undefined,
    // Status and shipment type are column filters now; ignore old saved pill values.
    status: "all" as StatusFilter,
    shipmentType: "all" as ShipmentTypeFilter,
    columns: columnValues(applied.columns, VENDOR_FILTER_FIELDS),
    sortBy: applied.sort?.by,
    sortDir: applied.sort?.dir,
  }
}

/** Column filters for the vendor table. */
export function VendorFilterProvider({
  applied,
  onChange,
  children,
}: {
  applied: AppliedTableFilters
  onChange: (next: { columns: Record<string, FilterEntry[]>; sort: ColumnSort | undefined }) => void
  children: ReactNode
}) {
  const facetParams = useMemo(() => {
    const { search, status, shipmentType, columns } = vendorFilterParams(applied)
    return { search, status, shipmentType, columns }
  }, [applied])
  return (
    <ColumnFilterProvider
      columns={applied.columns}
      sort={applied.sort}
      fields={VENDOR_FILTER_FIELDS}
      sortLabels={VENDOR_SORT_LABELS}
      onChange={onChange}
      facetKey={[...vendorKeys.all, "facets", facetParams]}
      fetchFacets={(field) => vendorsService.getFacets(field, facetParams)}
    >
      {children}
    </ColumnFilterProvider>
  )
}
