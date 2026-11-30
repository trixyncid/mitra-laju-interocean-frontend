"use client"

import { useState } from "react"
import { IconLinkOff } from "@tabler/icons-react"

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

/**
 * Icon button that removes a line from a job or selling, after a confirm.
 * `onConfirm` gets a `done` callback to close the dialog once the change saved.
 */
export function RemoveLineButton({
  label,
  title,
  description,
  disabled,
  disabledReason,
  isPending,
  onConfirm,
}: {
  /** Accessible name, e.g. "Remove Trucking from this job". */
  label: string
  title: string
  description: string
  disabled?: boolean
  /** Shown as a tooltip when the button is disabled. */
  disabledReason?: string
  isPending: boolean
  onConfirm: (done: () => void) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={label}
          title={disabled && disabledReason ? disabledReason : label}
          disabled={disabled || isPending}
        >
          <IconLinkOff className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isPending}>
              Cancel
            </Button>
          </DialogClose>
          <DeleteConfirmButton
            isPending={isPending}
            idleLabel="Remove"
            pendingLabel="Removing…"
            onClick={() => onConfirm(() => setOpen(false))}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
