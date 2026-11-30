import type { ColumnFilterField } from "@/components/column-filter/types"

/** Excel-style filters on the vessel table. */
export const VESSEL_FILTER_FIELDS: Record<string, ColumnFilterField> = {
  vesselName: { label: "Vessel", kind: "list" },
  voyageNumber: { label: "Voyage", kind: "list" },
  etd: { label: "ETD", kind: "date" },
  eta: { label: "ETA", kind: "date" },
  closingReefer: { label: "Closing reefer", kind: "date" },
  status: { label: "Status", kind: "list" },
}

export const VESSEL_SORT_LABELS: Record<string, string> = {
  vesselName: "Vessel",
  voyageNumber: "Voyage",
  etd: "ETD",
  eta: "ETA",
  closingReefer: "Closing reefer",
}
