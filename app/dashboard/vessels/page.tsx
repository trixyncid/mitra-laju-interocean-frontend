"use client"

import { useMemo } from "react"

import { useVessels } from "@/hooks/use-vessels"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import { columns } from "./columns"
import { DataTable } from "./data-table"
import VesselForm from "@/components/forms/vessel-form"
import TableSkeleton from "@/components/loading/table-skeleton"
import ErrorPage from "@/components/error-page"
import {
    DashboardPage,
    DashboardPageCard,
    DashboardPageHeader,
} from "@/components/layout/dashboard-page"
import { ActionGate } from "@/components/write-gates"
import { VesselFilterProvider, vesselFilterParams } from "@/components/vessels/vessel-filter-provider"
import { useEntityHub } from "@/components/entities/entity-hub"
import { ListModeTabs, ListPivot, useListMode } from "@/components/pivot/list-pivot"
import { vesselKeys } from "@/lib/query-keys"
import { vesselsService } from "@/services/vessels.service"
import type { Vessel } from "./columns"
import { VESSEL_PIVOT_FIELDS, VESSEL_PIVOT_PRESETS } from "./pivot-fields"

export default function VesselMasterDataPage() {
    const {
        applied,
        page,
        pageSize,
        setApplied,
        setPage,
        setPageSize,
        isRestored,
    } = usePersistedTableState("vessels", 50)
    const params = useMemo(
        () => ({ page, pageSize, ...vesselFilterParams(applied) }),
        [page, pageSize, applied]
    )
    const [mode, setMode] = useListMode()
    const hub = useEntityHub()
    // Pivot: every row matching the table's search and column filters (sort doesn't matter).
    const pivotFilters = useMemo(() => {
        const { search, columns } = vesselFilterParams(applied)
        return { search, columns }
    }, [applied])
    const activeFilters = (applied.search ? 1 : 0) + Object.keys(pivotFilters.columns ?? {}).length
    const { data, isLoading, error } = useVessels(params, isRestored && mode === "table")
    const vessels = data?.items ?? []
    const pagination = data?.pagination ?? { page, pageSize, total: 0, totalPages: 1 }

    if (error) return <ErrorPage />

    return (
        <DashboardPage atmosphere>
            <DashboardPageHeader
                title="Vessels"
                description="Vessels and voyages with their departure (ETD), arrival (ETA) and the last day to bring reefer containers."
                action={
                    <ActionGate module="VESSEL" action="create">
                        <VesselForm
                            mode="create"
                            id={undefined}
                            vesselName={undefined}
                            voyageNumber={undefined}
                            etd={undefined}
                            eta={undefined}
                            closingReefer={undefined}
                            isActive={true}
                        />
                    </ActionGate>
                }
            />
            <ListModeTabs mode={mode} onChange={setMode} label="Vessels view" />
            <DashboardPageCard>
                {mode === "pivot" && isRestored ? (
                    <ListPivot<Vessel>
                        noun="vessels"
                        queryKey={[...vesselKeys.lists(), "pivot", pivotFilters]}
                        fetchPage={(page, size) => vesselsService.getAll({ ...pivotFilters, page, pageSize: size })}
                        activeFilters={activeFilters}
                        fields={VESSEL_PIVOT_FIELDS}
                        storageKey="vessels"
                        presets={VESSEL_PIVOT_PRESETS}
                        getRowLabel={(row) => `${row.vesselName} ${row.voyageNumber}`}
                        onOpenRecord={(row) => row.id && hub.openView("vessel", row.id, `${row.vesselName} ${row.voyageNumber}`)}
                    />
                ) : (
                <VesselFilterProvider
                    applied={applied}
                    onChange={({ columns: nextColumns, sort }) => setApplied({ ...applied, columns: nextColumns, sort })}
                >
                    {!isRestored || isLoading ? (
                        <TableSkeleton />
                    ) : (
                        <DataTable
                            columns={columns}
                            data={vessels}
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
                </VesselFilterProvider>
                )}
            </DashboardPageCard>
        </DashboardPage>
    )
}
