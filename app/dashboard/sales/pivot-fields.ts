import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import { JOB_STATE_LABEL, salesPnl } from "@/components/sales/sales-pnl"
import { parseLocalDate } from "@/lib/date-input"
import type { PivotField } from "@/lib/pivot"
import { salesBilling } from "@/lib/sales-billing"
import { formatShipmentStatus } from "@/lib/shipment-status"
import { vesselLabel } from "@/lib/shipment-reference"
import { SALES_TYPE_LABEL, type Sales } from "@/lib/types/sales"
import { vendorInvoiceLineGross } from "@/lib/utils"

const titleCase = (value: string | null | undefined) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : null

const ops = (row: Sales) => row.shipment?.shipmentOperational

/** Pivot fields for sales jobs; money is before tax, as in the table. */
export const SALES_PIVOT_FIELDS: PivotField<Sales>[] = [
  { key: "customer", label: "Customer", kind: "dimension", get: (r) => r.customer?.customerName },
  { key: "jobType", label: "Job type", kind: "dimension", get: (r) => SALES_TYPE_LABEL[r.salesType] },
  { key: "billing", label: "Billing", kind: "dimension", get: (r) => salesBilling(r).label },
  { key: "marginState", label: "Margin health", kind: "dimension", get: (r) => JOB_STATE_LABEL[salesPnl(r).state] },
  { key: "shipmentType", label: "Shipment type", kind: "dimension", get: (r) => titleCase(ops(r)?.shipmentType) },
  { key: "shipmentStatus", label: "Shipment status", kind: "dimension", get: (r) => (r.shipment ? formatShipmentStatus(r.shipment.status) : null) },
  { key: "origin", label: "Origin port", kind: "dimension", get: (r) => ops(r)?.portDeparture?.portName },
  { key: "destination", label: "Destination port", kind: "dimension", get: (r) => ops(r)?.portDestination?.portName },
  { key: "vessel", label: "Voyage", kind: "dimension", get: (r) => vesselLabel(ops(r)?.vessel) },
  { key: "vendor", label: "Cost vendor", kind: "dimension", get: (r) => r.costings.map((c) => c.vendor.vendorName) },
  { key: "opened", label: "Opened", kind: "date", get: (r) => r.createdAt },
  { key: "eta", label: "ETA", kind: "date", get: (r) => parseLocalDate(ops(r)?.eta) },
  { key: "createdBy", label: "Created by", kind: "dimension", get: (r) => r.createdBy?.name },
  { key: "jobs", label: "Jobs", kind: "measure", get: () => 1 },
  { key: "revenue", label: "Revenue", kind: "measure", format: "idr", get: (r) => salesPnl(r).revenue },
  { key: "cost", label: "Cost", kind: "measure", format: "idr", get: (r) => salesPnl(r).cost },
  { key: "profit", label: "Profit", kind: "measure", format: "idr", get: (r) => salesPnl(r).margin },
  {
    key: "marginPercent",
    label: "Margin % (per job)",
    kind: "measure",
    format: "percent",
    get: (r) => {
      const { revenue, margin } = salesPnl(r)
      return revenue > 0 ? margin / revenue : null
    },
  },
  {
    key: "unbilled",
    label: "Not billed (revenue)",
    kind: "measure",
    format: "idr",
    get: (r) => r.sellings.filter((s) => !s.customerInvoice).reduce((sum, s) => sum + vendorInvoiceLineGross(s), 0),
  },
  {
    key: "uncharged",
    label: "Cost not charged",
    kind: "measure",
    format: "idr",
    get: (r) => salesPnl(r).unbilled.reduce((sum, c) => sum + vendorInvoiceLineGross(c), 0),
  },
  { key: "costLines", label: "Cost lines", kind: "measure", get: (r) => r.costings.length },
  { key: "sellingLines", label: "Selling lines", kind: "measure", get: (r) => r.sellings.length },
  { key: "invoices", label: "Customer invoices", kind: "measure", get: (r) => r._count.customerInvoices },
]

export const SALES_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Profit by customer and month",
    config: { rows: ["customer"], columns: ["opened"], dateGrain: { opened: "month" }, values: [{ field: "profit", agg: "sum" }] },
  },
  {
    name: "Jobs by billing status",
    config: {
      rows: ["billing"],
      values: [
        { field: "jobs", agg: "sum" },
        { field: "revenue", agg: "sum" },
        { field: "unbilled", agg: "sum" },
      ],
    },
  },
  {
    name: "Margin by job type",
    config: {
      rows: ["jobType", "shipmentType"],
      values: [
        { field: "revenue", agg: "sum" },
        { field: "cost", agg: "sum" },
        { field: "profit", agg: "sum" },
        { field: "marginPercent", agg: "avg" },
      ],
    },
  },
]
