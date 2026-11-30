import type { Service } from "@/app/dashboard/services/columns"
import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import type { PivotField } from "@/lib/pivot"

export const SERVICE_PIVOT_FIELDS: PivotField<Service>[] = [
  { key: "service", label: "Service", kind: "dimension", get: (r) => r.serviceName },
  { key: "code", label: "Code", kind: "dimension", get: (r) => r.serviceCode },
  { key: "status", label: "Status", kind: "dimension", get: (r) => (r.isActive ? "Active" : "Inactive") },
  {
    key: "coverage",
    label: "Vendor coverage",
    kind: "dimension",
    get: (r) => {
      const n = r._count?.vendors ?? 0
      return n === 0 ? "No vendor" : n === 1 ? "One vendor" : "Several vendors"
    },
  },
  { key: "services", label: "Services", kind: "measure", get: () => 1 },
  { key: "vendors", label: "Vendors", kind: "measure", get: (r) => r._count?.vendors ?? 0 },
]

export const SERVICE_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Vendors per service",
    config: { rows: ["service"], values: [{ field: "vendors", agg: "sum" }], sort: { by: "value", dir: "desc" } },
  },
  {
    // Services with no or one vendor are where a booking can get stuck.
    name: "Vendor coverage",
    config: { rows: ["coverage", "service"], values: [{ field: "services", agg: "sum" }] },
  },
]
