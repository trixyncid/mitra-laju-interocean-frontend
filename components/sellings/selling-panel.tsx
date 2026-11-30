"use client"

import { JobQuickAdd } from "@/components/sales/add-to-job"
import { useState, type ReactNode } from "react"
import Link from "next/link"
import {
  IconArrowUpRight,
  IconCalculator,
  IconFileInvoice,
  IconPencil,
  IconPlus,
  IconTag,
  IconTrash,
  IconUser,
  IconX,
} from "@tabler/icons-react"

import { CustomerInvoiceFormDialog } from "@/components/customer-invoices/customer-invoice-form-dialog"
import { INVOICE_STATUS_TONE } from "@/components/customer-invoices/invoice-format"
import { useOptionalEntityHub } from "@/components/entities/entity-hub"
import { RecordLink } from "@/components/record-link"
import { RemoveLineButton } from "@/components/sales/remove-line-button"
import { formatIdr } from "@/components/dashboard/overview-card"
import { CostingMultiPicker } from "@/components/sellings/costing-multi-picker"
import { SellingFormDialog } from "@/components/sellings/selling-form-dialog"
import {
  formatPercent,
  linkedCostingLabel,
  MARGIN_LABEL,
  MARGIN_TONE,
  sellingMargin,
} from "@/components/sellings/selling-margin"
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
import { Skeleton } from "@/components/ui/skeleton"
import { SellingWriteGate } from "@/components/write-gates"
import { useDeleteSellingLine, useLinkSellingCostings, useSellingLine, useUnlinkSellingCosting } from "@/hooks/use-selling-lines"
import { usePermissions } from "@/hooks/use-permissions"
import { CUSTOMER_INVOICE_MODULE_ENABLED } from "@/lib/feature-flags"
import type { Costing } from "@/lib/types/costing"
import type { Selling } from "@/lib/types/selling"
import {
  cn,
  localDate,
  vendorInvoiceInvoiceLineNet,
  vendorInvoiceLineGross,
  vendorInvoiceLinePph23Amount,
  vendorInvoiceLineVatAmount,
} from "@/lib/utils"

function amount(value: number | string, digits = 2) {
  return Number(value).toLocaleString("id-ID", { maximumFractionDigits: digits })
}

/** Pick costs to charge on a selling. Also used on the sales job page. */
export function LinkCostingsDialog({
  selling,
  trigger,
}: {
  selling: Pick<Selling, "id" | "sellingDescription" | "salesId">
  trigger?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<Costing[]>([])
  const link = useLinkSellingCostings(selling.id)
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (link.isPending) return
        setOpen(next)
        if (next) setSelected([])
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <IconPlus className="size-4" />
            Add costs
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add costs</DialogTitle>
          <DialogDescription>
            Pick the costs charged on “{selling.sellingDescription}”. Costs already charged on another selling aren&apos;t shown.
          </DialogDescription>
        </DialogHeader>
        <CostingMultiPicker selected={selected} onChange={setSelected} enabled={open} salesId={selling.salesId} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={link.isPending}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            disabled={selected.length === 0 || link.isPending}
            onClick={() => link.mutate(selected.map((costing) => costing.id), { onSuccess: () => setOpen(false) })}
          >
            {link.isPending ? "Adding…" : `Add ${selected.length || ""} cost${selected.length === 1 ? "" : "s"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DeleteSellingButton({ selling, onDeleted }: { selling: Selling; onDeleted?: () => void }) {
  const [open, setOpen] = useState(false)
  const remove = useDeleteSellingLine()
  return (
    <Dialog open={open} onOpenChange={(next) => !remove.isPending && setOpen(next)}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Delete selling line" title="Delete selling line">
          <IconTrash className="text-[var(--mli-on-error-container)]" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete selling line?</DialogTitle>
          <DialogDescription>
            “{selling.sellingDescription}” will be removed.
            {selling.costings.length > 0
              ? ` Its ${selling.costings.length} cost${selling.costings.length === 1 ? "" : "s"} will no longer be charged on anything.`
              : ""}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={remove.isPending}>
              Cancel
            </Button>
          </DialogClose>
          <DeleteConfirmButton
            isPending={remove.isPending}
            onClick={() => remove.mutate(selling.id, { onSuccess: () => { setOpen(false); onDeleted?.() } })}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function SellingPanel({
  sellingId,
  onClose,
  onDeleted,
  showOpenFullPage = true,
  className,
}: {
  sellingId: string
  /** Set in quick look, which shows a close button. */
  onClose?: () => void
  onDeleted?: () => void
  showOpenFullPage?: boolean
  className?: string
}) {
  const { data: selling, isLoading, error } = useSellingLine(sellingId)
  const unlink = useUnlinkSellingCosting(sellingId)
  const { can } = usePermissions()
  const hub = useOptionalEntityHub()

  if (isLoading) {
    return (
      <div className={cn("space-y-5 p-6", className)}>
        <Skeleton className="h-12 w-2/3 rounded-full" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    )
  }
  if (error || !selling) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-3 p-10 text-center", className)}>
        <p className="text-sm text-muted-foreground">{error?.message ?? "This selling line could not be loaded."}</p>
        {onClose ? <Button variant="outline" onClick={onClose}>Close</Button> : null}
      </div>
    )
  }

  const { revenue, cost, margin, percent, state } = sellingMargin(selling, selling.costings)
  const rate = Number(selling.currencyPrice)
  const costShare = revenue > 0 ? Math.min(100, (cost / revenue) * 100) : cost > 0 ? 100 : 0
  const customer = selling.sales?.customer
  const invoice = selling.customerInvoice
  const canInvoice = CUSTOMER_INVOICE_MODULE_ENABLED && can("CUSTOMER_INVOICE", "create")

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <header className="border-b border-border p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl brand-fill">
              <IconTag className="size-6" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold leading-snug tracking-[-0.02em] text-foreground sm:text-xl">
                {selling.sellingDescription}
              </h2>
              <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                <IconUser className="size-4 shrink-0" />
                {customer ? (
                  <RecordLink
                    module="CUSTOMER"
                    href={`/dashboard/customers/${customer.id}`}
                    view={{ type: "customer", id: customer.id, title: customer.customerName }}
                    className="truncate hover:text-foreground hover:underline"
                  >
                    {customer.customerName} ({customer.customerCode})
                  </RecordLink>
                ) : (
                  <span className="truncate">No customer</span>
                )}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {showOpenFullPage ? (
              <Button asChild variant="ghost" size="icon" aria-label="Open full page" title="Open full page">
                <Link href={`/dashboard/sellings/${selling.id}`}>
                  <IconArrowUpRight />
                </Link>
              </Button>
            ) : null}
            <SellingWriteGate action="delete">
              <DeleteSellingButton selling={selling} onDeleted={onDeleted} />
            </SellingWriteGate>
            {onClose ? (
              <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close details">
                <IconX />
              </Button>
            ) : null}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className={cn("rounded-full px-3 py-1 text-xs font-medium", MARGIN_TONE[state])}>
            {state === "uncosted" ? MARGIN_LABEL.uncosted : `${MARGIN_LABEL[state]} · ${formatPercent(percent)}`}
          </span>
          {selling.sales ? (
            <RecordLink
              module="SALES"
              href={`/dashboard/sales/${selling.sales.id}`}
              view={{ type: "sales", id: selling.sales.id, title: selling.sales.salesNumber }}
              title="Open the sales job"
              className="rounded-full bg-secondary px-3 py-1 font-mono text-xs font-medium text-secondary-foreground hover:underline"
            >
              {selling.sales.salesNumber}
            </RecordLink>
          ) : (
            <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">No sales job</span>
          )}
          {selling.sales ? <JobQuickAdd job={selling.sales} /> : null}
          {CUSTOMER_INVOICE_MODULE_ENABLED ? (
            invoice ? (
              <RecordLink
                module="CUSTOMER_INVOICE"
                href={`/dashboard/customer-invoices/${invoice.id}`}
                view={{ type: "customerInvoice", id: invoice.id, title: invoice.customerInvoiceNumber }}
                title="The customer invoice this line is billed on"
                className={cn("rounded-full px-3 py-1 font-mono text-xs font-medium hover:underline", INVOICE_STATUS_TONE[invoice.customerInvoiceStatus])}
              >
                {invoice.customerInvoiceNumber}
              </RecordLink>
            ) : (
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">Not billed</span>
            )
          ) : null}
          <SellingWriteGate>
            <SellingFormDialog
              mode="edit"
              selling={selling}
              trigger={
                <Button variant="outline">
                  <IconPencil className="size-4" />
                  Edit line
                </Button>
              }
            />
          </SellingWriteGate>
          {canInvoice && !invoice && selling.sales ? (
            <CustomerInvoiceFormDialog
              mode="create"
              salesId={selling.sales.id}
              onSaved={(created) => hub?.openView("customerInvoice", created.id, created.customerInvoiceNumber)}
              trigger={
                <Button>
                  <IconFileInvoice className="size-4" />
                  Create invoice
                </Button>
              }
            />
          ) : null}
          {selling.updatedBy?.name ? (
            <p className="ml-auto text-xs text-muted-foreground">
              Updated {localDate(selling.updatedAt)} by {selling.updatedBy.name}
            </p>
          ) : null}
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
        <section aria-label="Charge">
          <p className="mb-2 text-sm text-muted-foreground">
            <span className="tabular-nums text-foreground">{amount(selling.quantity, 0)}</span> ×{" "}
            <span className="tabular-nums text-foreground">{amount(selling.price)}</span>
            {rate !== 1 ? (
              <>
                {" "}× <span className="tabular-nums text-foreground">{amount(rate)}</span> rate
              </>
            ) : null}
            {Number(selling.vatPercentage) ? ` · VAT ${amount(selling.vatPercentage)}%` : ""}
            {Number(selling.pph23Percentage) ? ` · PPH 23 ${amount(selling.pph23Percentage)}%` : ""}
          </p>
          <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-border sm:grid-cols-4">
            {[
              { label: "Revenue", value: vendorInvoiceLineGross(selling), sign: "" },
              { label: "VAT", value: vendorInvoiceLineVatAmount(selling), sign: "+ " },
              { label: "PPH 23", value: vendorInvoiceLinePph23Amount(selling), sign: "− " },
            ].map((item) => (
              <div key={item.label} className="border-b border-r border-border p-3.5 sm:border-b-0">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="mt-1 text-[15px] font-medium tabular-nums text-foreground">
                  {item.sign}
                  {formatIdr(item.value)}
                </p>
              </div>
            ))}
            <div className="bg-primary p-3.5 text-primary-foreground">
              <p className="text-xs opacity-80">Net to invoice</p>
              <p className="mt-1 text-[17px] font-semibold tabular-nums">{formatIdr(vendorInvoiceInvoiceLineNet(selling))}</p>
            </div>
          </div>
        </section>

        <section aria-label="Costs and profit" className="rounded-xl border border-border p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium text-foreground">Costs & profit</h3>
              <p className="text-xs text-muted-foreground">Before tax: revenue minus the costs charged on this line</p>
            </div>
            <SellingWriteGate>
              <LinkCostingsDialog selling={selling} />
            </SellingWriteGate>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <p className="text-xs text-muted-foreground">Revenue</p>
              <p className="font-medium tabular-nums">{formatIdr(revenue)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Cost</p>
              <p className="font-medium tabular-nums">{selling.costings.length ? formatIdr(cost) : "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Profit</p>
              <p
                className={cn(
                  "font-medium tabular-nums",
                  state === "loss" && "text-[var(--mli-negative)]",
                  state === "healthy" && "text-[var(--mli-positive)]"
                )}
              >
                {state === "uncosted" ? "—" : formatIdr(margin)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Margin %</p>
              <p className="font-medium tabular-nums">{state === "uncosted" ? "—" : formatPercent(percent)}</p>
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--mli-success-container)]" role="img" aria-label={`Cost is ${Math.round(costShare)}% of revenue`}>
            <div
              className={cn("h-full rounded-full", state === "loss" ? "bg-[var(--mli-negative)]" : "bg-primary")}
              style={{ width: `${costShare}%` }}
            />
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">Bar: cost as a share of revenue; the green remainder is profit.</p>

          {selling.costings.length === 0 ? (
            <p className="mt-4 rounded-lg bg-muted/70 px-3 py-4 text-center text-sm text-muted-foreground">
              No costs added. Add the costs charged on this line to see its profit.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {selling.costings.map((costing) => (
                <li key={costing.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                    <IconCalculator className="size-4 text-muted-foreground" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <RecordLink module="COSTING"
                      href={`/dashboard/costings/${costing.id}`}
                      view={{ type: "costing", id: costing.id, title: linkedCostingLabel(costing) }}
                      className="block truncate text-sm font-medium text-foreground hover:underline"
                    >
                      {linkedCostingLabel(costing)}
                    </RecordLink>
                    <p className="truncate text-xs text-muted-foreground">
                      <RecordLink
                        module="VENDOR"
                        href={`/dashboard/vendors/${costing.vendor.id}`}
                        view={{ type: "vendor", id: costing.vendor.id }}
                        className="hover:text-foreground hover:underline"
                      >
                        {costing.vendor.vendorName}
                      </RecordLink>
                      {costing.costingSource === "VENDOR_INVOICE" ? " · from vendor invoice" : " · manual"}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-medium tabular-nums">{formatIdr(vendorInvoiceLineGross(costing))}</span>
                  <SellingWriteGate>
                    <RemoveLineButton
                      label={`Remove ${linkedCostingLabel(costing)} from this selling`}
                      title="Remove this cost?"
                      description={`“${linkedCostingLabel(costing)}” will no longer be charged on “${selling.sellingDescription}”. The cost itself is kept.`}
                      isPending={unlink.isPending}
                      onConfirm={(done) => unlink.mutate(costing.id, { onSuccess: done })}
                    />
                  </SellingWriteGate>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
