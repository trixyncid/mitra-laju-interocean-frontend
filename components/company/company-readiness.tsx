"use client"

import Link from "next/link"
import { IconAlertTriangle, IconArrowUpRight } from "@tabler/icons-react"

import { usePermissions } from "@/hooks/use-permissions"
import { canManageRoles } from "@/lib/permissions"
import { cn } from "@/lib/utils"

const COMPANY_HREF = "/dashboard/company"

/** Who can fill in the company details: admins get a link, everyone else knows whom to ask. */
export function useCanEditCompany() {
  const { role } = usePermissions()
  return canManageRoles(role)
}

/**
 * Warns that printed invoices will be missing our address, NPWP, bank account…
 * `newTab` keeps an open form (e.g. a new invoice) from being lost.
 */
export function MissingCompanyDetails({
  missing,
  newTab = false,
  className,
}: {
  missing: string[] | undefined
  newTab?: boolean
  className?: string
}) {
  const canEdit = useCanEditCompany()
  if (!missing?.length) return null
  return (
    <div
      role="status"
      className={cn(
        "flex gap-2.5 rounded-xl bg-[var(--mli-warning-container)] px-3.5 py-3 text-sm text-[var(--mli-on-warning-container)]",
        className
      )}
    >
      <IconAlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1">
        <p>
          <span className="font-medium">Invoices print without our {listJoin(missing.map((m) => (m === m.toUpperCase() ? m : m.toLowerCase())))}.</span>{" "}
          {canEdit ? null : "Ask an admin to add them in Admin › Company details."}
        </p>
        {canEdit ? (
          <Link
            href={COMPANY_HREF}
            target={newTab ? "_blank" : undefined}
            className="inline-flex items-center gap-1 font-medium underline underline-offset-4"
          >
            Fill in company details
            <IconArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        ) : null}
      </div>
    </div>
  )
}

/** "a, b and c" */
export function listJoin(items: string[]) {
  return items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`
}
