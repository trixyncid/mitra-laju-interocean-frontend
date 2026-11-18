"use client"

import PortForm from "../forms/port-form";
import { Row } from "@tanstack/react-table";
import { Port } from "@/app/dashboard/ports/columns";
import { useDeletePort } from "@/hooks/use-ports";
import { usePermissions } from "@/hooks/use-permissions";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogDescription, DialogFooter, DialogClose, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DeleteConfirmButton } from "@/components/ui/delete-confirm-button";
import { IconTrash } from "@tabler/icons-react";
import { useState } from "react";

export default function PortActionCell({ row }: { row: Pick<Row<Port>, "original"> }) {
    const { can } = usePermissions()
    const deletePort = useDeletePort()
    const [open, setOpen] = useState(false)

    const canEdit = can("PORT", "edit")
    const canDelete = can("PORT", "delete")
    if (!canEdit && !canDelete) return null

    return (
        <div className="flex items-center gap-x-2">
            {canEdit ? (
            <PortForm mode="edit" portName={row.original.portName} portCountry={row.original.portCountry} isActive={row.original.isActive} id={row.original.id} />
            ) : null}
            {canDelete ? (
            <Dialog open={open} onOpenChange={(next) => { if (deletePort.isPending) return; setOpen(next) }}>
                <DialogTrigger asChild>
                    <Button variant="ghost" size="icon"><IconTrash className="text-[var(--mli-on-error-container)] hover:bg-[var(--mli-error-container)]" /></Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Port</DialogTitle>
                    </DialogHeader>
                    <DialogDescription>
                        Are you sure you want to delete this port? This action cannot be undone.
                    </DialogDescription>
                    <DialogFooter>
                        <DeleteConfirmButton
                            isPending={deletePort.isPending}
                            onClick={() => {
                                deletePort.mutate(row.original.id ?? "", {
                                    onSuccess: () => {
                                        setOpen(false)
                                    }
                                })
                            }}
                        />
                        <DialogClose asChild>
                            <Button variant="secondary" disabled={deletePort.isPending}>Cancel</Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            ) : null}
        </div>
    )
}