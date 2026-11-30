"use client"

import dynamic from "next/dynamic"
import { useRef, type ComponentType } from "react"

import type { JobRef } from "@/components/entities/entity-hub"
import { useSales } from "@/hooks/use-sales"
import type { EntityType } from "@/lib/entities"
import { CREATE as operationsCreate } from "@/components/entities/areas/operations"
import { CREATE as commercialCreate } from "@/components/entities/areas/commercial"
import { CREATE as invoicesCreate } from "@/components/entities/areas/invoices"
import { CREATE as partiesCreate } from "@/components/entities/areas/parties"
import { CREATE as referenceCreate } from "@/components/entities/areas/reference"

/**
 * How to create one record from anywhere: a dialog rendered in place, or a
 * full create page for the bigger forms. `onCreated(id)` lets the caller open
 * the new record's quick view straight away.
 */
export type CreateDialogProps = {
  onClose: () => void
  onCreated: (id?: string) => void
  /** The sales job a new cost or selling starts in (the one on screen, or picked by the caller). */
  job?: JobRef
}
export type CreateTarget = { href: string } | { Dialog: ComponentType<CreateDialogProps> }

const load = (loader: () => Promise<ComponentType<CreateDialogProps>>) =>
  dynamic(async () => ({ default: await loader() }), { ssr: false })

/** Dialogs that take `open`/`onOpenChange`/`onCreated`. */
const close = (onClose: () => void) => (open: boolean) => {
  if (!open) onClose()
}

/**
 * For dialogs that take `mode`/`defaultOpen`/`onOpenChange`/`onSaved`/`trigger`.
 * They may "Save and add another", so the quick view opens when the form
 * closes (on the last record saved), and their own trigger button is hidden.
 */
/** Pre-selects the job in a cost/selling form, with its number even when not in the first options page. */
function useJobDefaults(job?: JobRef) {
  const { data } = useSales(job && !job.salesNumber ? job.id : "")
  return job ? { defaultSalesId: job.id, defaultSalesLabel: job.salesNumber || data?.salesNumber } : {}
}

function useCloseWithLastSaved({ onClose, onCreated }: CreateDialogProps) {
  const last = useRef<string | undefined>(undefined)
  return {
    trigger: <span hidden />,
    onSaved: (saved: { id: string }) => {
      last.current = saved.id
    },
    onOpenChange: (open: boolean) => {
      if (open) return
      if (last.current) onCreated(last.current)
      else onClose()
    },
  }
}

const BASE_CREATE: Partial<Record<EntityType, CreateTarget>> = {
  shipment: { href: "/dashboard/shipments/new" },
  vendorInvoice: { href: "/dashboard/vendor-invoices/new" },
  user: { href: "/dashboard/users/new" },
  role: { href: "/dashboard/roles/new" },
  sales: {
    Dialog: load(async () => {
      const { SalesFormDialog } = await import("@/components/sales/sales-form-dialog")
      return function CreateSales(props: CreateDialogProps) {
        return <SalesFormDialog mode="create" defaultOpen {...useCloseWithLastSaved(props)} />
      }
    }),
  },
  costing: {
    Dialog: load(async () => {
      const { CostingFormDialog } = await import("@/components/costings/costing-form-dialog")
      return function CreateCosting(props: CreateDialogProps) {
        return <CostingFormDialog mode="create" defaultOpen {...useJobDefaults(props.job)} {...useCloseWithLastSaved(props)} />
      }
    }),
  },
  selling: {
    Dialog: load(async () => {
      const { SellingFormDialog } = await import("@/components/sellings/selling-form-dialog")
      return function CreateSelling(props: CreateDialogProps) {
        return <SellingFormDialog mode="create" defaultOpen {...useJobDefaults(props.job)} {...useCloseWithLastSaved(props)} />
      }
    }),
  },
  customerInvoice: {
    Dialog: load(async () => {
      const { CustomerInvoiceFormDialog } = await import("@/components/customer-invoices/customer-invoice-form-dialog")
      return function CreateCustomerInvoice(props: CreateDialogProps) {
        return <CustomerInvoiceFormDialog mode="create" defaultOpen {...useCloseWithLastSaved(props)} />
      }
    }),
  },
  customer: {
    Dialog: load(async () => {
      const { QuickAddCustomerDialog } = await import("@/components/forms/quick-add-customer-dialog")
      return function CreateCustomer({ onClose, onCreated }: CreateDialogProps) {
        return <QuickAddCustomerDialog open onOpenChange={close(onClose)} onCreated={(c) => onCreated(c.id)} />
      }
    }),
  },
  vendor: {
    Dialog: load(async () => {
      const { QuickAddVendorDialog } = await import("@/components/forms/quick-add-vendor-dialog")
      return function CreateVendor({ onClose, onCreated }: CreateDialogProps) {
        return <QuickAddVendorDialog open onOpenChange={close(onClose)} onCreated={(v) => onCreated(v.id)} />
      }
    }),
  },
  port: {
    Dialog: load(async () => {
      const { QuickAddPortDialog } = await import("@/components/forms/quick-add-port-dialog")
      return function CreatePort({ onClose, onCreated }: CreateDialogProps) {
        return <QuickAddPortDialog open onOpenChange={close(onClose)} onCreated={(p) => onCreated(p.id)} />
      }
    }),
  },
  vessel: {
    Dialog: load(async () => {
      const { QuickAddVesselDialog } = await import("@/components/forms/quick-add-vessel-dialog")
      return function CreateVessel({ onClose, onCreated }: CreateDialogProps) {
        return <QuickAddVesselDialog open onOpenChange={close(onClose)} onCreated={(v) => onCreated(v.id)} />
      }
    }),
  },
}

export const ENTITY_CREATE: Partial<Record<EntityType, CreateTarget>> = {
  ...BASE_CREATE,
  ...operationsCreate,
  ...commercialCreate,
  ...invoicesCreate,
  ...partiesCreate,
  ...referenceCreate,
}
