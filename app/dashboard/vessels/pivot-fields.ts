import type { Vessel } from "@/app/dashboard/vessels/columns"
import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import { parseLocalDate } from "@/lib/date-input"
import type { PivotField } from "@/lib/pivot"

const DAY = 24 * 60 * 60 * 1000

/** Days at sea from ETD to ETA; blank until both are known. */
export function transitDays(row: Pick<Vessel, "etd" | "eta">): number | null {
  const etd = parseLocalDate(row.etd)
  const eta = parseLocalDate(row.eta)
  return etd && eta ? Math.round((eta.getTime() - etd.getTime()) / DAY) : null
}

export const VESSEL_PIVOT_FIELDS: PivotField<Vessel>[] = [
  { key: "vessel", label: "Vessel", kind: "dimension", get: (r) => r.vesselName },
  { key: "voyage", label: "Voyage", kind: "dimension", get: (r) => r.voyageNumber },
  { key: "status", label: "Status", kind: "dimension", get: (r) => (r.isActive ? "Active" : "Inactive") },
  { key: "etd", label: "ETD", kind: "date", get: (r) => parseLocalDate(r.etd) },
  { key: "eta", label: "ETA", kind: "date", get: (r) => parseLocalDate(r.eta) },
  { key: "closingReefer", label: "Closing reefer", kind: "date", get: (r) => parseLocalDate(r.closingReefer) },
  { key: "modifiedBy", label: "Modified by", kind: "dimension", get: (r) => (r.updatedBy as { name?: string } | undefined)?.name },
  { key: "voyages", label: "Voyages", kind: "measure", get: () => 1 },
  { key: "transitDays", label: "Transit days", kind: "measure", get: transitDays },
]

export const VESSEL_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Voyages by vessel and ETD month",
    config: { rows: ["vessel"], columns: ["etd"], dateGrain: { etd: "month" }, values: [{ field: "voyages", agg: "sum" }] },
  },
  {
    // What has to be at the port for reefers, week by week.
    name: "Closing reefer by week",
    config: { rows: ["closingReefer", "vessel"], dateGrain: { closingReefer: "week" }, values: [{ field: "voyages", agg: "sum" }] },
  },
  {
    name: "Average transit days by vessel",
    config: { rows: ["vessel"], values: [{ field: "transitDays", agg: "avg" }, { field: "voyages", agg: "sum" }] },
  },
]
