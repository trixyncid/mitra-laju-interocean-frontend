"use client"

import { useMemo } from "react"

import { columns, type Service } from "./columns"
import ServiceForm from "@/components/forms/service-form"
import ErrorPage from "@/components/error-page"
import TableSkeleton from "@/components/loading/table-skeleton"
import {
  DashboardPage,
  DashboardPageCard,
  DashboardPageHeader,
} from "@/components/layout/dashboard-page"
import { ServerEntityDataTable } from "@/components/server-entity-data-table"
import { ActionGate } from "@/components/write-gates"
import { usePersistedTableState } from "@/hooks/use-persisted-table-state"
import { useServices } from "@/hooks/use-services"
import { ACTIVE_STATUS_OPTIONS, type TableFilterConfig } from "@/lib/data-table-filters"
import { useEntityHub } from "@/components/entities/entity-hub"
import { ListModeTabs, ListPivot, useListMode } from "@/components/pivot/list-pivot"
import { serviceKeys } from "@/lib/query-keys"
import { servicesService } from "@/services/services.service"
import { SERVICE_PIVOT_FIELDS, SERVICE_PIVOT_PRESETS } from "./pivot-fields"

const serviceFilters: TableFilterConfig<Service> = {
  status: {
    id: "isActive",
    label: "Status",
    options: ACTIVE_STATUS_OPTIONS,
    getValue: (row) => row.isActive,
  },
}

export default function ServiceMasterDataPage() {
  const { applied, page, pageSize, setApplied, setPage, setPageSize, isRestored } =
    usePersistedTableState("services", 50)
  const [mode, setMode] = useListMode()
  const hub = useEntityHub()
  const filters = useMemo(
    () => ({ search: applied.search || undefined, status: applied.status as "all" | "true" | "false" }),
    [applied]
  )
  const params = useMemo(() => ({ page, pageSize, ...filters }), [page, pageSize, filters])
  const activeFilters = (filters.search ? 1 : 0) + (filters.status !== "all" ? 1 : 0)
  const { data, isLoading, error } = useServices(params, isRestored && mode === "table")
  const services = data?.items ?? []
  const pagination = data?.pagination ?? { page, pageSize, total: 0, totalPages: 1 }

  if (error) return <ErrorPage />

  return (
    <DashboardPage atmosphere>
      <DashboardPageHeader
        title="Services"
        description="The services you book to vendors on a shipment. Tag vendors with the services they provide so the shipment form suggests the right ones."
        action={
          <ActionGate module="SERVICE" action="create">
            <ServiceForm mode="create" serviceCode={undefined} serviceName={undefined} isActive={true} id={undefined} />
          </ActionGate>
        }
      />
      <ListModeTabs mode={mode} onChange={setMode} label="Services view" />
      <DashboardPageCard>
        {mode === "pivot" && isRestored ? (
          <ListPivot<Service>
            noun="services"
            queryKey={[...serviceKeys.lists(), "pivot", filters]}
            fetchPage={(page, size) => servicesService.getAll({ ...filters, page, pageSize: size })}
            activeFilters={activeFilters}
            fields={SERVICE_PIVOT_FIELDS}
            storageKey="services"
            presets={SERVICE_PIVOT_PRESETS}
            getRowLabel={(row) => row.serviceName}
            onOpenRecord={(row) => row.id && hub.openView("service", row.id, row.serviceName)}
          />
        ) : !isRestored || isLoading ? (
          <TableSkeleton />
        ) : (
          <ServerEntityDataTable
            columns={columns}
            data={services}
            page={pagination.page}
            pageSize={pagination.pageSize}
            totalPages={pagination.totalPages}
            totalRows={pagination.total}
            applied={applied}
            onApply={setApplied}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            searchPlaceholder="Search by service name or code..."
            filters={serviceFilters}
          />
        )}
      </DashboardPageCard>
    </DashboardPage>
  )
}
