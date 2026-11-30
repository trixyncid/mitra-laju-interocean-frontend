"use client"

import dynamic from "next/dynamic"
import type { ComponentType } from "react"

import type { EntityType } from "@/lib/entities"
import { VIEWS as operationsViews } from "@/components/entities/areas/operations"
import { VIEWS as commercialViews } from "@/components/entities/areas/commercial"
import { VIEWS as invoicesViews } from "@/components/entities/areas/invoices"
import { VIEWS as partiesViews } from "@/components/entities/areas/parties"
import { VIEWS as referenceViews } from "@/components/entities/areas/reference"

/** What every quick view gets: the record id and a way to close the sheet. */
export type QuickViewProps = { id: string; onClose: () => void }

const load = (loader: () => Promise<ComponentType<QuickViewProps>>) =>
  dynamic(async () => ({ default: await loader() }), { ssr: false })

/**
 * The side-sheet body for each record type. Loaded on demand so the global
 * host doesn't pull every panel into the first page load.
 */
const BASE_VIEWS: Partial<Record<EntityType, ComponentType<QuickViewProps>>> = {
  shipment: load(async () => {
    const { ShipmentDetailPanel } = await import("@/components/shipments/shipment-detail-panel")
    return function ShipmentQuickView({ id, onClose }: QuickViewProps) {
      return <ShipmentDetailPanel shipmentId={id} onClose={onClose} onDeleted={onClose} className="h-full" />
    }
  }),
  sales: load(async () => {
    const { SalesPanel } = await import("@/components/sales/sales-panel")
    return function SalesQuickView({ id, onClose }: QuickViewProps) {
      return <SalesPanel salesId={id} onClose={onClose} onDeleted={onClose} className="h-full" />
    }
  }),
  costing: load(async () => {
    const { CostingPanel } = await import("@/components/costings/costing-panel")
    return function CostingQuickView({ id, onClose }: QuickViewProps) {
      return <CostingPanel costingId={id} onClose={onClose} onDeleted={onClose} className="h-full" />
    }
  }),
  selling: load(async () => {
    const { SellingPanel } = await import("@/components/sellings/selling-panel")
    return function SellingQuickView({ id, onClose }: QuickViewProps) {
      return <SellingPanel sellingId={id} onClose={onClose} onDeleted={onClose} className="h-full" />
    }
  }),
  customerInvoice: load(async () => {
    const { CustomerInvoicePanel } = await import("@/components/customer-invoices/customer-invoice-panel")
    return function CustomerInvoiceQuickView({ id, onClose }: QuickViewProps) {
      return <CustomerInvoicePanel invoiceId={id} onClose={onClose} onDeleted={onClose} className="h-full" />
    }
  }),
  vendorInvoice: load(async () => {
    const { VendorInvoicePanel } = await import("@/components/vendor-invoices/vendor-invoice-panel")
    return function VendorInvoiceQuickView({ id, onClose }: QuickViewProps) {
      return <VendorInvoicePanel vendorInvoiceId={id} onClose={onClose} onDeleted={onClose} className="h-full" />
    }
  }),
}

export const ENTITY_VIEWS: Partial<Record<EntityType, ComponentType<QuickViewProps>>> = {
  ...BASE_VIEWS,
  ...operationsViews,
  ...commercialViews,
  ...invoicesViews,
  ...partiesViews,
  ...referenceViews,
}
