"use client"

import { useState } from "react"
import Link from "next/link"
import { IconCrown, IconPencil, IconShieldLock, IconTrash, IconUser } from "@tabler/icons-react"

import { ACCESS_GROUPS } from "@/components/roles/module-access-editor"
import { RowActions } from "@/components/row-actions/row-actions"
import { Button } from "@/components/ui/button"
import { DeleteConfirmButton } from "@/components/ui/delete-confirm-button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { isFinancialModule, isModuleEnabled } from "@/lib/feature-flags"
import { MODULE_LABEL } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import type { Role } from "@/services/roles.service"

const VISIBLE_MODULES = ACCESS_GROUPS.flatMap((group) => group.modules).filter(
  (appModule) => !isFinancialModule(appModule) || isModuleEnabled(appModule)
)

/** "Full access: … · Can edit: … · View only: …" in plain words. */
export function accessSummary(role: Role) {
  const byModule = new Map(role.permissions.map((row) => [row.module, row]))
  const full: string[] = []
  const edit: string[] = []
  const view: string[] = []
  for (const appModule of VISIBLE_MODULES) {
    const row = byModule.get(appModule)
    if (!row?.canView) continue
    const list = row.canDelete ? full : row.canCreate || row.canEdit ? edit : view
    list.push(MODULE_LABEL[appModule])
  }
  return [
    full.length ? `Full access: ${full.join(", ")}` : null,
    edit.length ? `Can edit: ${edit.join(", ")}` : null,
    view.length ? `View only: ${view.join(", ")}` : null,
  ].filter(Boolean).join(" · ")
}

function PeopleStack({ count }: { count: number }) {
  const shown = Math.min(count, 4)
  return (
    <span className="flex items-center gap-2">
      {shown ? (
        <span className="flex" aria-hidden>
          {Array.from({ length: shown }, (_, index) => (
            <span
              key={index}
              className={cn(
                "flex size-7 items-center justify-center rounded-full bg-muted text-muted-foreground ring-2 ring-card",
                index && "-ml-2"
              )}
            >
              <IconUser className="size-3.5" />
            </span>
          ))}
        </span>
      ) : null}
      <span className="text-sm text-muted-foreground">
        {count === 0 ? "No one yet" : count === 1 ? "1 person" : `${count} people`}
      </span>
    </span>
  )
}

function DeleteRoleButton({
  role,
  onDelete,
  deleting,
}: {
  role: Role
  onDelete: (onSuccess?: () => void) => void
  deleting: boolean
}) {
  const [open, setOpen] = useState(false)
  const inUse = role._count.users > 0

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (deleting) return
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          disabled={inUse || deleting}
          aria-label={`Delete role ${role.name}`}
          className="text-[var(--mli-on-error-container)] hover:bg-[var(--mli-error-container)] hover:text-[var(--mli-on-error-container)]"
        >
          <IconTrash className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete role {role.name}?</DialogTitle>
        </DialogHeader>
        <DialogDescription>
          The role &ldquo;{role.name}&rdquo; will be deleted. This cannot be undone.
        </DialogDescription>
        <DialogFooter>
          <DeleteConfirmButton isPending={deleting} onClick={() => onDelete(() => setOpen(false))} />
          <DialogClose asChild>
            <Button variant="outline" disabled={deleting}>
              Cancel
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function RoleCard({
  role,
  onDelete,
  deleting,
}: {
  role: Role
  onDelete: (onSuccess?: () => void) => void
  deleting: boolean
}) {
  const summary = role.isSystem ? "Full access to every page." : accessSummary(role)

  return (
    <li
      className={cn(
        "surface surface-lift relative flex flex-col overflow-hidden rounded-2xl",
        role.isSystem && "ring-1 ring-primary/25"
      )}
    >
      {role.isSystem ? <span aria-hidden className="brand-fill h-1.5 w-full" /> : null}
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl",
              role.isSystem ? "brand-fill" : "surface-inset text-primary"
            )}
          >
            {role.isSystem ? <IconCrown className="size-5" /> : <IconShieldLock className="size-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <Link
              href={`/dashboard/roles/${role.id}`}
              className="block truncate text-[15px] font-semibold text-foreground after:absolute after:inset-0 hover:underline"
            >
              {role.name}
            </Link>
            <p className="truncate font-mono text-xs text-muted-foreground">{role.slug}</p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
              role.isSystem ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
            )}
          >
            {role.isSystem ? "System" : "Custom"}
          </span>
        </div>

        <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">
          {role.isSystem
            ? "Can open and change everything. This role cannot be changed."
            : role.description || "No description yet."}
        </p>

        <p className="surface-inset rounded-xl p-3 text-sm text-foreground">
          {summary || "No pages yet. Open the role to choose what it can do."}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <PeopleStack count={role._count.users} />
          {/* Above the card-wide link so the buttons stay clickable. */}
          <div className="relative z-10 flex items-center gap-1">
            <RowActions name={role.name} view={{ type: "role", id: role.id }} />
            <Button variant="outline" asChild>
              <Link href={`/dashboard/roles/${role.id}`}>
                <IconPencil className="size-4" />
                {role.isSystem ? "Open" : "Edit"}
              </Link>
            </Button>
            {!role.isSystem ? <DeleteRoleButton role={role} onDelete={onDelete} deleting={deleting} /> : null}
          </div>
        </div>
        {!role.isSystem && role._count.users > 0 ? (
          <p className="text-xs text-muted-foreground">
            To delete this role, first give its users a different role.
          </p>
        ) : null}
      </div>
    </li>
  )
}
