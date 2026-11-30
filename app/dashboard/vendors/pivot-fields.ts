import type { Vendor } from "@/app/dashboard/vendors/columns"
import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import type { PivotField } from "@/lib/pivot"
import { formatShipmentType } from "@/lib/shipment-types"

const updatedByName = (row: Vendor) => (typeof row.updatedBy === "string" ? row.updatedBy : row.updatedBy?.name)

export const VENDOR_PIVOT_FIELDS: PivotField<Vendor>[] = [
  { key: "vendor", label: "Vendor", kind: "dimension", get: (r) => r.vendorName },
  { key: "code", label: "Vendor code", kind: "dimension", get: (r) => r.vendorCode },
  { key: "service", label: "Service", kind: "dimension", get: (r) => (r.services ?? []).map((s) => s.serviceName) },
  { key: "shipmentType", label: "Shipment type", kind: "dimension", get: (r) => (r.shipmentTypes ?? []).map((t) => formatShipmentType(t) ?? t) },
  { key: "status", label: "Status", kind: "dimension", get: (r) => (r.isActive ? "Active" : "Inactive") },
  { key: "taxId", label: "Has tax ID (NPWP)", kind: "dimension", get: (r) => (r.npwp?.trim() ? "Yes" : "No") },
  { key: "created", label: "Created", kind: "date", get: (r) => r.createdAt },
  { key: "modified", label: "Modified", kind: "date", get: (r) => r.updatedAt },
  { key: "modifiedBy", label: "Modified by", kind: "dimension", get: updatedByName },
  { key: "vendors", label: "Vendors", kind: "measure", get: () => 1 },
  { key: "services", label: "Services", kind: "measure", get: (r) => r.services?.length ?? 0 },
]

export const VENDOR_PIVOT_PRESETS: PivotPreset[] = [
  {
    // How many active suppliers each service can be bought from.
    name: "Vendors by service",
    config: { rows: ["service"], columns: ["status"], values: [{ field: "vendors", agg: "sum" }], sort: { by: "value", dir: "desc" } },
  },
  {
    name: "Vendors by shipment type",
    config: { rows: ["shipmentType"], columns: ["status"], values: [{ field: "vendors", agg: "sum" }] },
  },
  {
    name: "Service coverage by shipment type",
    config: { rows: ["service"], columns: ["shipmentType"], values: [{ field: "vendors", agg: "sum" }] },
  },
]
