import { RECONCILIATION_LABEL, reconcile } from "@/components/costings/costing-reconciliation"
import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import type { PivotField } from "@/lib/pivot"
import type { Costing } from "@/lib/types/costing"
import { SALES_TYPE_LABEL } from "@/lib/types/sales"
import {
  vendorInvoiceInvoiceLineNet,
  vendorInvoiceLineGross,
  vendorInvoiceLinePph23Amount,
  vendorInvoiceLineVatAmount,
} from "@/lib/utils"

const bills = (row: Costing) => row.vendorInvoiceBreakdowns.map((line) => line.vendorInvoice)

/** Pivot fields for costing lines, with the same amounts as the table. */
export const COSTING_PIVOT_FIELDS: PivotField<Costing>[] = [
  { key: "vendor", label: "Vendor", kind: "dimension", get: (r) => r.vendor.vendorName },
  { key: "source", label: "Source", kind: "dimension", get: (r) => (r.costingSource === "VENDOR_INVOICE" ? "From vendor invoice" : "Typed in") },
  { key: "matchState", label: "Vendor invoice match", kind: "dimension", get: (r) => RECONCILIATION_LABEL[reconcile(r).state] },
  { key: "vendorBill", label: "Vendor invoice", kind: "dimension", get: (r) => [...new Set(bills(r).map((b) => b.vendorInvoiceNumber))] },
  {
    key: "vendorBillStatus",
    label: "Vendor invoice status",
    kind: "dimension",
    get: (r) => [...new Set(bills(r).map((b) => (b.status === "PAID" ? "Paid" : "Unpaid")))],
  },
  { key: "salesJob", label: "Sales job", kind: "dimension", get: (r) => r.sales?.salesNumber ?? "Not in a job" },
  { key: "customer", label: "Customer", kind: "dimension", get: (r) => r.sales?.customer?.customerName },
  { key: "jobType", label: "Job type", kind: "dimension", get: (r) => (r.sales ? SALES_TYPE_LABEL[r.sales.salesType] : null) },
  { key: "charged", label: "Charged on a selling", kind: "dimension", get: (r) => (r.selling ? "Charged" : "Not charged") },
  { key: "created", label: "Created", kind: "date", get: (r) => r.createdAt },
  { key: "createdBy", label: "Created by", kind: "dimension", get: (r) => r.createdBy?.name },
  { key: "lines", label: "Lines", kind: "measure", get: () => 1 },
  { key: "quantity", label: "Quantity", kind: "measure", get: (r) => Number(r.quantity) },
  { key: "gross", label: "Before tax", kind: "measure", format: "idr", get: vendorInvoiceLineGross },
  { key: "vat", label: "VAT", kind: "measure", format: "idr", get: vendorInvoiceLineVatAmount },
  { key: "pph23", label: "PPh 23", kind: "measure", format: "idr", get: vendorInvoiceLinePph23Amount },
  { key: "net", label: "Net", kind: "measure", format: "idr", get: vendorInvoiceInvoiceLineNet },
  { key: "billed", label: "Vendor invoiced (net)", kind: "measure", format: "idr", get: (r) => reconcile(r).billed },
  { key: "variance", label: "Invoice difference (net)", kind: "measure", format: "idr", get: (r) => reconcile(r).variance },
]

export const COSTING_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Cost by vendor and month",
    config: { rows: ["vendor"], columns: ["created"], dateGrain: { created: "month" }, values: [{ field: "gross", agg: "sum" }] },
  },
  {
    name: "Cost by vendor invoice match",
    config: {
      rows: ["matchState", "vendor"],
      values: [
        { field: "lines", agg: "sum" },
        { field: "net", agg: "sum" },
        { field: "billed", agg: "sum" },
        { field: "variance", agg: "sum" },
      ],
    },
  },
  {
    name: "Costs not charged, by sales job",
    config: {
      rows: ["salesJob"],
      values: [{ field: "gross", agg: "sum" }, { field: "lines", agg: "sum" }],
      filters: { charged: ["Not charged"] },
      filterFields: ["charged"],
      sort: { by: "value", dir: "desc" },
    },
  },
]
