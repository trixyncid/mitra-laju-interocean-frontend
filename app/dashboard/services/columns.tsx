"use client"

import { ColumnDef } from "@tanstack/react-table"
import ServiceActionCell from "@/components/action-cell/service-action-cell"
import { RowActions } from "@/components/row-actions/row-actions"
import { StatusChip } from "@/components/ui/status-chip"
import { primaryText, secondaryText } from "@/lib/design"
import { actionColumn, numberSort, sortDescFirst, sortHeader, textSort } from "@/lib/data-table"

export type Service = {
    id?: string
    serviceCode: string
    serviceName: string
    isActive: boolean
    updatedBy?: string
    updatedAt?: string
    /** How many vendors are tagged with this service (list responses only). */
    _count?: { vendors: number }
}

/** A service as it appears on a vendor or a shipment line. */
export type ServiceRef = {
    id: string
    serviceCode: string
    serviceName: string
}

export const columns: ColumnDef<Service>[] = [
    {
        accessorKey: "serviceName",
        header: ({ column }) => sortHeader(column, "Service"),
        ...textSort,
        cell: ({ row }) => <span className={primaryText}>{row.original.serviceName}</span>,
    },
    {
        accessorKey: "serviceCode",
        header: ({ column }) => sortHeader(column, "Code"),
        ...textSort,
        cell: ({ row }) => <span className={secondaryText}>{row.original.serviceCode}</span>,
    },
    {
        id: "vendors",
        accessorFn: (row) => row._count?.vendors ?? 0,
        header: ({ column }) => sortHeader(column, "Vendors"),
        ...numberSort,
        cell: ({ row }) => <span className={secondaryText}>{row.original._count?.vendors ?? 0}</span>,
    },
    {
        accessorKey: "isActive",
        header: ({ column }) => sortHeader(column, "Status"),
        ...sortDescFirst,
        cell: ({ row }) => <StatusChip active={row.original.isActive} />,
    },
    {
        ...actionColumn,
        header: "Action",
        cell: ({ row }) => (
            <RowActions
                name={row.original.serviceName}
                view={{ type: "service", id: row.original.id ?? "" }}
                primary={<ServiceActionCell row={row} />}
            />
        ),
    },
]
