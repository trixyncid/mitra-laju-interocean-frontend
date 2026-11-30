import type { ColumnFilterField } from "@/components/column-filter/types"

/** Excel-style filters on the vendor list (table headers). */
export const VENDOR_FILTER_FIELDS: Record<string, ColumnFilterField> = {
  vendor: { label: "Vendor", kind: "list" },
  status: { label: "Status", kind: "list" },
  shipmentType: { label: "Shipment type", kind: "list" },
  service: { label: "Services", kind: "list" },
  modifiedDate: { label: "Modified", kind: "date" },
}

export const VENDOR_SORT_LABELS: Record<string, string> = {
  vendorName: "Vendor name",
  vendorCode: "Vendor code",
  updatedAt: "Modified",
}
