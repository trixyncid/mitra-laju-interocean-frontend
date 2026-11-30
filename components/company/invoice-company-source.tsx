"use client"

import { useState } from "react"
import { IconRefresh } from "@tabler/icons-react"

import { MissingCompanyDetails } from "@/components/company/company-readiness"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useRefreshInvoiceCompany } from "@/hooks/use-company"
import { usePermissions } from "@/hooks/use-permissions"
import { snapshotIsOutdated } from "@/lib/company-letterhead"
import type { Company } from "@/lib/types/company"
import type { CustomerInvoice } from "@/lib/types/customer-invoice"
import { localDate } from "@/lib/utils"

/**
 * On the print page: which company details this invoice prints (the ones it
 * was issued with, or the current ones), and a way to switch to the current
 * ones when they have changed since.
 */
export function InvoiceCompanySource({ invoice, company }: { invoice: CustomerInvoice; company: Company | undefined }) {
  const { can } = usePermissions()
  const refresh = useRefreshInvoiceCompany()
  const [asking, setAsking] = useState(false)
  const snapshot = invoice.companySnapshot
  const outdated = snapshotIsOutdated(company, snapshot)
  const missing = snapshot
    ? [
        !snapshot.address && "Address",
        !snapshot.npwp && "NPWP",
        !snapshot.bankAccounts.length && "Bank account",
        !snapshot.signatoryName && "Signatory name",
      ].filter((item): item is string => Boolean(item))
    : company?.missing

  return (
    <div className="space-y-2 border-t border-border/70 pt-3">
      <p className="text-sm font-medium text-foreground">Company details</p>
      <p className="text-xs text-muted-foreground">
        {snapshot
          ? `As they were when this invoice was issued (${localDate(snapshot.takenAt)}).`
          : "The current company details."}
        {outdated ? " They have changed since." : ""}
      </p>
      {outdated && can("CUSTOMER_INVOICE", "edit") ? (
        <Button variant="outline" className="w-full" onClick={() => setAsking(true)}>
          <IconRefresh />
          Use current details
        </Button>
      ) : null}
      <MissingCompanyDetails missing={missing} />

      <Dialog open={asking} onOpenChange={(open) => !refresh.isPending && setAsking(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Use the current company details?</DialogTitle>
            <DialogDescription>
              {invoice.customerInvoiceNumber} will print the current address, NPWP, bank accounts and signature instead of
              the ones it was issued with. Do this only to fix a mistake: a customer who already has this invoice will
              see different details on the new printout.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={refresh.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              disabled={refresh.isPending}
              onClick={() => refresh.mutate(invoice.id, { onSuccess: () => setAsking(false) })}
            >
              {refresh.isPending ? "Updating…" : "Use current details"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
