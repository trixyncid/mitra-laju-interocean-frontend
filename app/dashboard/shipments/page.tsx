"use client"

import { Suspense, useEffect, useMemo } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { IconPlus } from "@tabler/icons-react"

import { columns } from "./columns"
import { DataTable } from "./data-table"
import { useShipments } from "@/hooks/use-shipments"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import TableSkeleton from "@/components/loading/table-skeleton"
import ErrorPage from "@/components/error-page"
import { Button } from "@/components/ui/button"
import {
    DashboardPage,
    DashboardPageCard,
    DashboardPageHeader,
} from "@/components/layout/dashboard-page"
import { PermissionGate } from "@/components/permission-gate"
import { ShipmentFilterProvider, shipmentFilterParams } from "@/components/shipments/shipment-filter-provider"
import { groupSortParams, useShipmentGroupBy } from "@/components/shipments/shipment-grouping"
import { ListModeTabs, ListPivot, useListMode } from "@/components/pivot/list-pivot"
import { useEntityHub } from "@/components/entities/entity-hub"
import { shipmentKeys } from "@/lib/query-keys"
import { shipmentReference } from "@/lib/shipment-reference"
import { shipmentsService } from "@/services/shipments.service"
import { SHIPMENT_PIVOT_PRESETS, shipmentPivotFields, type ShipmentPivotRow } from "./pivot-fields"

function ShipmentsContent() {
    const router = useRouter()
    // Old split-view links (?shipment=<id>) now open the shipment's own page.
    const searchParams = useSearchParams()
    const linkedShipment = searchParams.get("shipment")
    const [mode, setMode] = useListMode()
    const hub = useEntityHub()
    useEffect(() => {
        if (linkedShipment) router.replace(`/dashboard/shipments/${encodeURIComponent(linkedShipment)}`)
    }, [linkedShipment, router])

    const {
        applied,
        page,
        pageSize,
        setApplied,
        setPage,
        setPageSize,
        isRestored,
    } = usePersistedTableState("shipments")
    const [groupBy, setGroupBy] = useShipmentGroupBy()

    const params = useMemo(
        () => ({ page, pageSize, ...shipmentFilterParams(applied), ...groupSortParams(groupBy, applied) }),
        [page, pageSize, applied, groupBy]
    )

    const { data, isLoading, error } = useShipments(params, isRestored && !linkedShipment && mode === "table")

    // Pivot: every row matching the table's search and column filters (sort doesn't matter).
    const pivotFilters = useMemo(() => {
        const { search, columns } = shipmentFilterParams(applied)
        return { search, columns }
    }, [applied])
    const activeFilters = (applied.search ? 1 : 0) + Object.keys(pivotFilters.columns ?? {}).length
    const shipments = data?.items ?? []
    const pagination = data?.pagination ?? {
        page,
        pageSize,
        total: 0,
        totalPages: 1,
    }

    if (error) return <ErrorPage message={error.message} />

    return (
        <DashboardPage>
            <DashboardPageHeader
                className="mb-5 lg:mb-6"
                title="Shipments"
                description="View and manage shipments and their linked sales."
                action={
                    <PermissionGate resource="shipments" action="create" fallback={null}>
                        <Button asChild>
                            <Link href="/dashboard/shipments/new">
                                <IconPlus className="size-4" />
                                New shipment
                            </Link>
                        </Button>
                    </PermissionGate>
                }
            />
            <ListModeTabs mode={mode} onChange={setMode} label="Shipments view" />
            <DashboardPageCard>
                {mode === "pivot" && isRestored && !linkedShipment ? (
                    <ListPivot<ShipmentPivotRow>
                        noun="shipments"
                        queryKey={[...shipmentKeys.lists(), "pivot", pivotFilters]}
                        fetchPage={(page, size) => shipmentsService.getAll({ ...pivotFilters, page, pageSize: size })}
                        activeFilters={activeFilters}
                        fields={shipmentPivotFields}
                        storageKey="shipments"
                        presets={SHIPMENT_PIVOT_PRESETS}
                        getRowLabel={shipmentReference}
                        onOpenRecord={(row) => row.id && hub.openView("shipment", row.id, shipmentReference(row))}
                    />
                ) : !isRestored || isLoading || linkedShipment ? (
                    <TableSkeleton />
                ) : (
                    <ShipmentFilterProvider
                        applied={applied}
                        onChange={({ columns: nextColumns, sort }) =>
                            setApplied({ ...applied, columns: nextColumns, sort })
                        }
                    >
                        <DataTable
                            columns={columns}
                            data={shipments}
                            page={pagination.page}
                            pageSize={pagination.pageSize}
                            totalPages={pagination.totalPages}
                            totalRows={pagination.total}
                            applied={applied}
                            onApply={setApplied}
                            onPageChange={setPage}
                            onPageSizeChange={setPageSize}
                            groupBy={groupBy}
                            onGroupByChange={(next) => {
                                setGroupBy(next)
                                setPage(1)
                            }}
                        />
                    </ShipmentFilterProvider>
                )}
            </DashboardPageCard>
        </DashboardPage>
    )
}

export default function ShipmentPage() {
    return (
        <Suspense fallback={null}>
            <ShipmentsContent />
        </Suspense>
    )
}
