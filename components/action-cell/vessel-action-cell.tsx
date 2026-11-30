import { Row } from "@tanstack/react-table";
import { Vessel } from "@/app/dashboard/vessels/columns";
import VesselForm from "../forms/vessel-form";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogDescription, DialogFooter, DialogClose, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { DeleteConfirmButton } from "../ui/delete-confirm-button";
import { IconTrash } from "@tabler/icons-react";
import { useDeleteVessel } from "@/hooks/use-vessels";
import { useState } from "react";
import { usePermissions } from "@/hooks/use-permissions";

export default function VesselActionCell({ row, onDeleted }: { row: Pick<Row<Vessel>, "original">; onDeleted?: () => void }) {
    const { can } = usePermissions()
    const deleteVessel = useDeleteVessel()
    const [open, setOpen] = useState(false)

    const canEdit = can("VESSEL", "edit")
    const canDelete = can("VESSEL", "delete")
    if (!canEdit && !canDelete) return null

    return (
        <div className="flex items-center gap-x-2">
            {canEdit ? (
            <VesselForm mode="edit" vesselName={row.original.vesselName} voyageNumber={row.original.voyageNumber} etd={row.original.etd ?? undefined} eta={row.original.eta ?? undefined} closingReefer={row.original.closingReefer ?? undefined} isActive={row.original.isActive} id={row.original.id ?? undefined} />
            ) : null}
            {canDelete ? (
            <Dialog open={open} onOpenChange={(next) => { if (deleteVessel.isPending) return; setOpen(next) }}>
                <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={`Delete vessel ${row.original.vesselName}`}><IconTrash className="text-[var(--mli-on-error-container)] hover:bg-[var(--mli-error-container)]" /></Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete vessel</DialogTitle>
                    </DialogHeader>
                    <DialogDescription>
                        Delete vessel {row.original.vesselName} (voyage {row.original.voyageNumber})? This cannot be undone.
                    </DialogDescription>
                    <DialogFooter>
                        <DeleteConfirmButton
                            isPending={deleteVessel.isPending}
                            onClick={() => {
                                deleteVessel.mutate(row.original.id ?? "", {
                                    onSuccess: () => {
                                        setOpen(false)
                                        onDeleted?.()
                                    }
                                })
                            }}
                        />
                        <DialogClose asChild>
                            <Button variant="outline" disabled={deleteVessel.isPending}>Cancel</Button>
                        </DialogClose>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            ) : null}
        </div>
    )
};