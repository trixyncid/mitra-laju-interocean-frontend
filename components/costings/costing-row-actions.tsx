"use client"

import { useState } from "react"
import { IconArrowUpRight, IconCopy, IconPencil, IconTrash } from "@tabler/icons-react"

import { CostingFormDialog } from "@/components/costings/costing-form-dialog"
import { RowActions } from "@/components/row-actions/row-actions"
import { useDeleteCosting } from "@/hooks/use-costings"
import { usePermissions } from "@/hooks/use-permissions"
import { costingLabel, type Costing } from "@/lib/types/costing"

/** Quick look, open, edit, copy and delete for one costing row. */
export function CostingRowActions({ costing }: { costing: Costing }) {
  const { can } = usePermissions()
  const remove = useDeleteCosting()
  const [editing, setEditing] = useState(false)
  const name = costingLabel(costing)

  return (
    <>
      <RowActions
        name={name}
        view={{ type: "costing", id: costing.id }}
        menu={[
          [
            { label: "Open full page", icon: <IconArrowUpRight />, href: `/dashboard/costings/${costing.id}` },
          ],
          [
            can("COSTING", "edit") && { label: "Edit line", icon: <IconPencil />, onSelect: () => setEditing(true) },
            { label: "Copy description", icon: <IconCopy />, copy: name },
          ],
          [
            can("COSTING", "delete") && {
              label: "Delete line",
              icon: <IconTrash />,
              tone: "danger",
              confirm: {
                title: "Delete costing line?",
                description: `This removes "${name}" from ${costing.vendor.vendorName}. It can't be undone.`,
                onConfirm: () => remove.mutateAsync(costing.id),
              },
            },
          ],
        ]}
      />
      {editing ? (
        <CostingFormDialog
          mode="edit"
          costing={costing}
          defaultOpen
          // The menu opens the form; it unmounts again when closed.
          trigger={<span hidden />}
          onOpenChange={(open) => !open && setEditing(false)}
        />
      ) : null}
    </>
  )
}
