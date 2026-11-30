"use client"

import { useMemo } from "react"

import { columns, type Port } from "./columns"
import PortForm from "@/components/forms/port-form"
import { usePorts } from "@/hooks/use-ports"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import TableSkeleton from "@/components/loading/table-skeleton"
import ErrorPage from "@/components/error-page"
import {
    DashboardPage,
    DashboardPageCard,
    DashboardPageHeader,
} from "@/components/layout/dashboard-page"
import { ActionGate } from "@/components/write-gates"
import { ServerEntityDataTable } from "@/components/server-entity-data-table"
import { ACTIVE_STATUS_OPTIONS, type TableFilterConfig } from "@/lib/data-table-filters"
import { useEntityHub } from "@/components/entities/entity-hub"
import { ListModeTabs, ListPivot, useListMode } from "@/components/pivot/list-pivot"
import { portKeys } from "@/lib/query-keys"
import { portsService } from "@/services/ports.service"
import { PORT_PIVOT_FIELDS, PORT_PIVOT_PRESETS } from "./pivot-fields"

const portFilters: TableFilterConfig<Port> = {
    status: {
        id: "isActive",
        label: "Status",
        options: ACTIVE_STATUS_OPTIONS,
        getValue: (row) => row.isActive,
    },
}

export default function PortMasterDataPage() {
    const {
        applied,
        page,
        pageSize,
        setApplied,
        setPage,
        setPageSize,
        isRestored,
    } = usePersistedTableState("ports")
    const [mode, setMode] = useListMode()
    const hub = useEntityHub()
    const filters = useMemo(
        () => ({ search: applied.search || undefined, status: applied.status as "all" | "true" | "false" }),
        [applied]
    )
    const params = useMemo(() => ({ page, pageSize, ...filters }), [page, pageSize, filters])
    const activeFilters = (filters.search ? 1 : 0) + (filters.status !== "all" ? 1 : 0)
    const { data, isLoading, error } = usePorts(params, isRestored && mode === "table")
    const ports = data?.items ?? []
    const pagination = data?.pagination ?? { page, pageSize, total: 0, totalPages: 1 }

    if (error) return <ErrorPage />

    return (
        <DashboardPage atmosphere>
            <DashboardPageHeader
                title="Ports"
                description="Every port you ship from or to. Inactive ports stay on old shipments but cannot be chosen for new ones."
                action={
                    <ActionGate module="PORT" action="create">
                        <PortForm mode="create" portName={undefined} portCountry={undefined} isActive={true} id={undefined} />
                    </ActionGate>
                }
            />
            <ListModeTabs mode={mode} onChange={setMode} label="Ports view" />
            <DashboardPageCard>
                {mode === "pivot" && isRestored ? (
                    <ListPivot<Port>
                        noun="ports"
                        queryKey={[...portKeys.lists(), "pivot", filters]}
                        fetchPage={(page, size) => portsService.getAll({ ...filters, page, pageSize: size })}
                        activeFilters={activeFilters}
                        fields={PORT_PIVOT_FIELDS}
                        storageKey="ports"
                        presets={PORT_PIVOT_PRESETS}
                        getRowLabel={(row) => row.portName}
                        onOpenRecord={(row) => row.id && hub.openView("port", row.id, row.portName)}
                    />
                ) : !isRestored || isLoading ? (
                    <TableSkeleton />
                ) : (
                    <ServerEntityDataTable
                        columns={columns}
                        data={ports}
                        page={pagination.page}
                        pageSize={pagination.pageSize}
                        totalPages={pagination.totalPages}
                        totalRows={pagination.total}
                        applied={applied}
                        onApply={setApplied}
                        onPageChange={setPage}
                        onPageSizeChange={setPageSize}
                        searchPlaceholder="Search by port name..."
                        filters={portFilters}
                    />
                )}
            </DashboardPageCard>
        </DashboardPage>
    )
}
