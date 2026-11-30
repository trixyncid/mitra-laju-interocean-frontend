"use client"

import { ColumnDef } from "@tanstack/react-table"
import PortActionCell from "@/components/action-cell/port-action-cell"
import { RowActions } from "@/components/row-actions/row-actions"
import { StatusChip } from "@/components/ui/status-chip"
import { primaryText, secondaryText } from "@/lib/design"
import { localDate } from "@/lib/utils"
import { actionColumn, dateSort, sortDescFirst, sortHeader, textSort } from "@/lib/data-table"

export type Port = {
    id?: string
    portName: string
    portCountry: string,
    updatedBy?: string,
    updatedAt?: string,
    isActive: boolean
}

export const columns: ColumnDef<Port>[] = [
    {
        accessorKey: "portName",
        header: ({ column }) => sortHeader(column, "Port"),
        ...textSort,
        cell: ({ row }) => <span className={primaryText}>{row.original.portName}</span>,
    },
    {
        accessorKey: "portCountry",
        header: ({ column }) => sortHeader(column, "Country"),
        ...textSort,
        cell: ({ row }) => <span className={secondaryText}>{row.original.portCountry || "—"}</span>,
    },
    {
        id: "updatedBy",
        accessorFn: (row) => (row.updatedBy as { name?: string } | string | undefined) ?? "",
        header: ({ column }) => sortHeader(column, "Modified by"),
        ...textSort,
        cell: ({ row }) => {
            const by = row.original.updatedBy as { name?: string } | string | undefined
            return <span className={secondaryText}>{typeof by === "string" ? by : by?.name}</span>
        },
    },
    {
        accessorKey: "updatedAt",
        header: ({ column }) => sortHeader(column, "Modified at"),
        ...dateSort,
        cell: ({ row }) => <span className={secondaryText}>{localDate(row.original.updatedAt as string)}</span>,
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
                name={row.original.portName}
                view={{ type: "port", id: row.original.id ?? "" }}
                primary={<PortActionCell row={row} />}
            />
        ),
    },
]
