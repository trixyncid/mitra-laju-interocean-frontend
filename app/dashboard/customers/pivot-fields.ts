import type { Customer } from "@/app/dashboard/customers/columns"
import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import type { PivotField } from "@/lib/pivot"
import { formatShipmentType } from "@/lib/shipment-types"

const updatedByName = (row: Customer) => (typeof row.updatedBy === "string" ? row.updatedBy : row.updatedBy?.name)

export const CUSTOMER_PIVOT_FIELDS: PivotField<Customer>[] = [
  { key: "customer", label: "Customer", kind: "dimension", get: (r) => r.customerName },
  { key: "code", label: "Customer code", kind: "dimension", get: (r) => r.customerCode },
  { key: "shipmentType", label: "Shipment type", kind: "dimension", get: (r) => (r.shipmentTypes ?? []).map((t) => formatShipmentType(t) ?? t) },
  { key: "status", label: "Status", kind: "dimension", get: (r) => (r.isActive ? "Active" : "Inactive") },
  { key: "taxId", label: "Has tax ID (NPWP)", kind: "dimension", get: (r) => (r.npwp?.trim() ? "Yes" : "No") },
  { key: "address", label: "Has address", kind: "dimension", get: (r) => (r.address?.trim() ? "Yes" : "No") },
  { key: "created", label: "Created", kind: "date", get: (r) => r.createdAt },
  { key: "modified", label: "Modified", kind: "date", get: (r) => r.updatedAt },
  { key: "modifiedBy", label: "Modified by", kind: "dimension", get: updatedByName },
  { key: "customers", label: "Customers", kind: "measure", get: () => 1 },
]

export const CUSTOMER_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Customers by shipment type and status",
    config: { rows: ["shipmentType"], columns: ["status"], values: [{ field: "customers", agg: "sum" }] },
  },
  {
    name: "New customers by month",
    config: { rows: ["created"], columns: [], dateGrain: { created: "month" }, values: [{ field: "customers", agg: "sum" }] },
  },
  {
    // Who still needs a tax ID before invoicing.
    name: "Missing tax ID by shipment type",
    config: { rows: ["shipmentType"], columns: ["taxId"], values: [{ field: "customers", agg: "sum" }] },
  },
]
