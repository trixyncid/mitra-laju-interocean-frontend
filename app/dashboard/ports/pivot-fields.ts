import type { Port } from "@/app/dashboard/ports/columns"
import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import type { PivotField } from "@/lib/pivot"

const byName = (value: unknown) =>
  typeof value === "string" ? value : (value as { name?: string } | null | undefined)?.name

export const PORT_PIVOT_FIELDS: PivotField<Port>[] = [
  { key: "country", label: "Country", kind: "dimension", get: (r) => r.portCountry },
  { key: "port", label: "Port", kind: "dimension", get: (r) => r.portName },
  { key: "status", label: "Status", kind: "dimension", get: (r) => (r.isActive ? "Active" : "Inactive") },
  { key: "modifiedBy", label: "Modified by", kind: "dimension", get: (r) => byName(r.updatedBy) },
  { key: "modified", label: "Modified at", kind: "date", get: (r) => r.updatedAt },
  { key: "ports", label: "Ports", kind: "measure", get: () => 1 },
]

export const PORT_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Ports by country",
    config: { rows: ["country"], values: [{ field: "ports", agg: "sum" }], sort: { by: "value", dir: "desc" } },
  },
  {
    name: "Active and inactive by country",
    config: { rows: ["country"], columns: ["status"], values: [{ field: "ports", agg: "sum" }] },
  },
]
