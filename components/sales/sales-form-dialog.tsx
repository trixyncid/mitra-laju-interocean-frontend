"use client"

import { useState, type ReactNode } from "react"
import { IconAlertTriangle, IconPackages, IconPlus, IconShip } from "@tabler/icons-react"

import { ShipmentPicker } from "@/components/sales/shipment-picker"
import { SearchableCombobox } from "@/components/searchable-combobox"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { FieldDescription } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useCustomerSearch } from "@/hooks/use-customer-search"
import { useCreateSales, useUpdateSales } from "@/hooks/use-sales"
import { shipmentReference } from "@/lib/shipment-reference"
import type { Sales, SalesShipment, SalesType, SalesUpdate } from "@/lib/types/sales"
import { cn } from "@/lib/utils"

const NONE = "-"

const TYPE_OPTIONS: { value: SalesType; title: string; body: string; icon: typeof IconShip }[] = [
  {
    value: "SHIPMENT",
    title: "Shipment",
    body: "One shipment with its costings and sellings.",
    icon: IconShip,
  },
  {
    value: "OTHERS",
    title: "Others",
    body: "Costings and sellings without a shipment, e.g. customs or trucking only.",
    icon: IconPackages,
  },
]

type FormState = {
  salesType: SalesType
  shipment: SalesShipment | null
  customerId: string
  salesMonth: string
}

const MONTH_NAMES = Array.from({ length: 12 }, (_, index) =>
  new Date(Date.UTC(2000, index, 1)).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" })
)
const YEARS_BACK = 5

/** Current year and month in Jakarta time, as the server numbers jobs. */
function jakartaNow() {
  const [year, month] = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }).split("-").map(Number)
  return { year, month }
}

const toSalesMonth = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}`

function initialState(sales?: Sales, defaultShipment?: SalesShipment): FormState {
  return {
    salesType: sales?.salesType ?? "SHIPMENT",
    shipment: sales?.shipment ?? defaultShipment ?? null,
    customerId: sales?.customerId ?? defaultShipment?.customerCodeId ?? NONE,
    salesMonth: toSalesMonth(jakartaNow().year, jakartaNow().month),
  }
}

export function SalesFormDialog({
  mode,
  sales,
  trigger,
  onSaved,
  defaultOpen = false,
  onOpenChange,
  defaultShipment,
}: {
  mode: "create" | "edit"
  sales?: Sales
  /** Prefill a new shipment job with this shipment, e.g. when started from the shipment itself. */
  defaultShipment?: SalesShipment
  trigger?: ReactNode
  onSaved?: (sales: Sales) => void
  /** Open on mount, e.g. when arriving from a "new sales job" link. */
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [open, setOpenState] = useState(defaultOpen)
  const setOpen = (next: boolean) => {
    setOpenState(next)
    onOpenChange?.(next)
  }
  const [values, setValues] = useState<FormState>(() => initialState(sales, defaultShipment))
  const [shipmentError, setShipmentError] = useState<string>()
  const [customerSearch, setCustomerSearch] = useState("")
  const createSales = useCreateSales()
  const updateSales = useUpdateSales()
  const pending = createSales.isPending || updateSales.isPending
  const customersQuery = useCustomerSearch(customerSearch, open)

  const now = jakartaNow()
  const [selectedYear, selectedMonth] = values.salesMonth.split("-").map(Number)
  // Switching to this year with a later month picked snaps back to this month.
  const setPeriod = (year: number, month: number) =>
    setValues((current) => ({
      ...current,
      salesMonth: toSalesMonth(year, year === now.year ? Math.min(month, now.month) : month),
    }))

  const isShipment = values.salesType === "SHIPMENT"
  const releasing = mode === "edit" && !isShipment && sales?.shipment ? sales.shipment : null

  const customerItems = (() => {
    const items = [
      { value: NONE, label: isShipment ? "Shipment's customer" : "No customer" },
      ...(customersQuery.data?.items ?? [])
        .filter((customer) => customer.id)
        .map((customer) => ({ value: customer.id as string, label: `${customer.customerName} (${customer.customerCode})` })),
    ]
    const known = [
      sales?.customer ? { value: sales.customer.id, label: `${sales.customer.customerName} (${sales.customer.customerCode})` } : null,
      values.shipment?.customerCode
        ? {
            value: values.shipment.customerCodeId,
            label: `${values.shipment.customerCode.customerName} (${values.shipment.customerCode.customerCode})`,
          }
        : null,
    ]
    for (const item of known) {
      if (item && !items.some((existing) => existing.value === item.value)) items.splice(1, 0, item)
    }
    return items
  })()

  const pickShipment = (shipment: SalesShipment | null) => {
    setShipmentError(undefined)
    setValues((current) => ({
      ...current,
      shipment,
      // Bill the shipment's customer unless one was picked by hand.
      customerId:
        shipment && (current.customerId === NONE || current.customerId === current.shipment?.customerCodeId)
          ? shipment.customerCodeId
          : current.customerId,
    }))
  }

  const submit = async () => {
    if (isShipment && !values.shipment) {
      setShipmentError("Choose the shipment for this job")
      return
    }
    const customerId = values.customerId === NONE ? null : values.customerId
    if (mode === "create") {
      const saved = await createSales.mutateAsync({
        salesType: values.salesType,
        ...(isShipment ? { shipmentId: values.shipment!.id } : {}),
        customerId,
        salesMonth: values.salesMonth,
      })
      onSaved?.(saved)
    } else {
      const changes: SalesUpdate = {}
      if (values.salesType !== sales!.salesType) changes.salesType = values.salesType
      if (isShipment && values.shipment?.id !== sales!.shipment?.id) changes.shipmentId = values.shipment!.id
      if (customerId !== sales!.customerId) changes.customerId = customerId
      const saved = Object.keys(changes).length ? await updateSales.mutateAsync({ id: sales!.id, sales: changes }) : sales!
      onSaved?.(saved)
    }
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return
        setOpen(next)
        if (next) {
          setValues(initialState(sales, defaultShipment))
          setShipmentError(undefined)
        }
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <IconPlus className="size-4" />
            New sales job
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "New sales job" : `Edit ${sales?.salesNumber}`}</DialogTitle>
          <DialogDescription>
            A sales job groups what a piece of work cost and what it was charged, so its profit is in one place.
            {mode === "create" ? " After saving, you'll add its costs and sellings on the job page." : ""}
          </DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
          className="space-y-5"
        >
          {mode === "create" ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">
                Sales period <span className="text-destructive">*</span>
              </legend>
              <div className="grid grid-cols-[1fr_7rem] gap-2 sm:w-80">
                <Select
                  value={String(selectedMonth)}
                  onValueChange={(month) => setPeriod(selectedYear, Number(month))}
                >
                  <SelectTrigger aria-label="Month" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTH_NAMES.map((name, index) => (
                      <SelectItem
                        key={name}
                        value={String(index + 1)}
                        // The server rejects future months.
                        disabled={selectedYear === now.year && index + 1 > now.month}
                      >
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={String(selectedYear)} onValueChange={(year) => setPeriod(Number(year), selectedMonth)}>
                  <SelectTrigger aria-label="Year" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: YEARS_BACK + 1 }, (_, back) => now.year - back).map((year) => (
                      <SelectItem key={year} value={String(year)}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <FieldDescription>
                The job is numbered in this month and year. Pick an earlier period to record past work. It can&apos;t
                be changed after saving.
              </FieldDescription>
            </fieldset>
          ) : null}

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-foreground">Type</legend>
            <div role="radiogroup" aria-label="Sales type" className="grid gap-2 sm:grid-cols-2">
              {TYPE_OPTIONS.map((option) => {
                const active = values.salesType === option.value
                const Icon = option.icon
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setShipmentError(undefined)
                      setValues((current) => ({ ...current, salesType: option.value }))
                    }}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-colors",
                      active ? "border-primary bg-secondary" : "border-border hover:border-input hover:bg-muted/60"
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full",
                        active ? "brand-fill" : "bg-muted text-muted-foreground"
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-foreground">{option.title}</span>
                      <span className="block text-xs text-muted-foreground">{option.body}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          {isShipment ? (
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-foreground">
                Shipment <span className="text-destructive">*</span>
              </legend>
              <ShipmentPicker value={values.shipment} onChange={pickShipment} enabled={open} error={shipmentError} />
            </fieldset>
          ) : releasing ? (
            <p className="flex items-start gap-2 rounded-xl bg-[var(--mli-warning-container)] px-3.5 py-3 text-sm text-[var(--mli-on-warning-container)]">
              <IconAlertTriangle className="mt-0.5 size-4 shrink-0" />
              Shipment {shipmentReference(releasing)} will be released from this job. Its costings and sellings stay.
            </p>
          ) : null}

          <SearchableCombobox
            label="Customer"
            description={isShipment ? "Defaults to the shipment's customer." : "Optional — who this work is for."}
            items={customerItems}
            value={values.customerId}
            onValueChange={(value) => setValues((current) => ({ ...current, customerId: value || NONE }))}
            onSearchTermChange={setCustomerSearch}
            placeholder="Search customer"
            emptyMessage="No customers found"
            isLoading={customersQuery.isLoading}
            isSearching={customersQuery.isFetching}
          />

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Create sales job" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>

      </DialogContent>
    </Dialog>
  )
}
