"use client"

import { useState } from "react"
import { IconCalculator, IconTag } from "@tabler/icons-react"

import { CostingFormDialog } from "@/components/costings/costing-form-dialog"
import { useOptionalEntityHub } from "@/components/entities/entity-hub"
import { AddLinesDialog } from "@/components/sales/add-lines-dialog"
import { SellingFormDialog } from "@/components/sellings/selling-form-dialog"
import { Button } from "@/components/ui/button"
import { usePermissions } from "@/hooks/use-permissions"
import type { Sales } from "@/lib/types/sales"
import type { SalesLineKind } from "@/services/sales.service"
import { cn } from "@/lib/utils"

export type JobRef = { id: string; salesNumber: string }

/** What this role may do when adding lines to a job: pick free ones, create new ones. */
export function useAddToJobAccess() {
  const { can, canPick } = usePermissions()
  const editJob = can("SALES", "edit")
  const access = (module: "COSTING" | "SELLING") => ({
    pick: editJob && canPick(module),
    create: editJob && can(module, "create"),
  })
  const costings = access("COSTING")
  const sellings = access("SELLING")
  return {
    costings,
    sellings,
    can: (kind: SalesLineKind) => {
      const a = kind === "costings" ? costings : sellings
      return a.pick || a.create
    },
  }
}

/**
 * Add costs or sellings to a job: pick lines that aren't in any job yet, or
 * create a new one already tied to the job. Mount it to start; `onClose`
 * runs when the user is done.
 */
export function AddToJobFlow({ sales, kind, onClose }: { sales: Sales; kind: SalesLineKind; onClose: () => void }) {
  const access = useAddToJobAccess()[kind]
  const [step, setStep] = useState<"pick" | "create">(access.pick ? "pick" : "create")
  const close = (open: boolean) => !open && onClose()
  // Hidden trigger: the form opens itself and unmounts when closed.
  const hiddenTrigger = <span hidden />

  if (!access.pick && !access.create) return null
  if (step === "pick") {
    return (
      <AddLinesDialog
        sales={sales}
        kind={kind}
        open
        onOpenChange={close}
        onCreateNew={access.create ? () => setStep("create") : undefined}
      />
    )
  }
  const Form = kind === "sellings" ? SellingFormDialog : CostingFormDialog
  return (
    <Form
      mode="create"
      defaultOpen
      defaultSalesId={sales.id}
      defaultSalesLabel={sales.salesNumber}
      trigger={hiddenTrigger}
      onOpenChange={close}
    />
  )
}

const KIND_UI = {
  costings: { label: "Add cost", icon: IconCalculator, key: "C" },
  sellings: { label: "Add selling", icon: IconTag, key: "S" },
} as const

/**
 * "Add cost" / "Add selling" for a job, usable on any page that shows one.
 * Opens the app-wide add flow, so the page underneath stays put.
 */
export function JobQuickAdd({
  job,
  kinds = ["costings", "sellings"],
  variant = "outline",
  showShortcuts = false,
  className,
}: {
  job: JobRef
  kinds?: SalesLineKind[]
  variant?: "outline" | "default"
  /** Show the C / S hint, only where the shortcut works (the job is open). */
  showShortcuts?: boolean
  className?: string
}) {
  const hub = useOptionalEntityHub()
  const access = useAddToJobAccess()
  const shown = kinds.filter((kind) => access.can(kind))
  if (!hub || shown.length === 0) return null

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {shown.map((kind) => {
        const { label, icon: Icon, key } = KIND_UI[kind]
        return (
          <Button
            key={kind}
            type="button"
            variant={variant}
            onClick={() => hub.addToJob(job, kind)}
            title={`${label} to ${job.salesNumber}${showShortcuts ? ` (${key})` : ""}`}
          >
            <Icon className="size-4" />
            {label}
            {showShortcuts ? (
              <kbd className="ml-1 hidden rounded border border-border px-1 text-[10px] font-normal text-muted-foreground sm:inline">
                {key}
              </kbd>
            ) : null}
          </Button>
        )
      })}
    </div>
  )
}
