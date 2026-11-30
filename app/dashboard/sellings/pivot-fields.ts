import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import { MARGIN_LABEL, sellingMargin } from "@/components/sellings/selling-margin"
import type { PivotField } from "@/lib/pivot"
import type { Selling } from "@/lib/types/selling"
import { SALES_TYPE_LABEL } from "@/lib/types/sales"
import { vendorInvoiceLinePph23Amount, vendorInvoiceLineVatAmount } from "@/lib/utils"

const billing = (row: Selling) =>
  !row.customerInvoice ? "Not billed" : row.customerInvoice.customerInvoiceStatus === "PAID" ? "Billed, paid" : "Billed, unpaid"

/** Pivot fields for selling lines; revenue and profit are before tax, as in the table. */
export const SELLING_PIVOT_FIELDS: PivotField<Selling>[] = [
  { key: "customer", label: "Customer", kind: "dimension", get: (r) => r.sales?.customer?.customerName },
  { key: "salesJob", label: "Sales job", kind: "dimension", get: (r) => r.sales?.salesNumber ?? "Not in a job" },
  { key: "jobType", label: "Job type", kind: "dimension", get: (r) => (r.sales ? SALES_TYPE_LABEL[r.sales.salesType] : null) },
  { key: "billing", label: "Billing", kind: "dimension", get: billing },
  { key: "invoice", label: "Customer invoice", kind: "dimension", get: (r) => r.customerInvoice?.customerInvoiceNumber },
  { key: "marginState", label: "Margin health", kind: "dimension", get: (r) => MARGIN_LABEL[sellingMargin(r, r.costings).state] },
  { key: "costVendor", label: "Cost vendor", kind: "dimension", get: (r) => [...new Set(r.costings.map((c) => c.vendor.vendorName))] },
  { key: "created", label: "Created", kind: "date", get: (r) => r.createdAt },
  { key: "createdBy", label: "Created by", kind: "dimension", get: (r) => r.createdBy?.name },
  { key: "lines", label: "Lines", kind: "measure", get: () => 1 },
  { key: "quantity", label: "Quantity", kind: "measure", get: (r) => Number(r.quantity) },
  { key: "revenue", label: "Revenue", kind: "measure", format: "idr", get: (r) => sellingMargin(r, r.costings).revenue },
  { key: "vat", label: "VAT", kind: "measure", format: "idr", get: vendorInvoiceLineVatAmount },
  { key: "pph23", label: "PPh 23", kind: "measure", format: "idr", get: vendorInvoiceLinePph23Amount },
  { key: "net", label: "Net to invoice", kind: "measure", format: "idr", get: (r) => sellingMargin(r, r.costings).net },
  { key: "cost", label: "Linked cost", kind: "measure", format: "idr", get: (r) => sellingMargin(r, r.costings).cost },
  { key: "profit", label: "Profit", kind: "measure", format: "idr", get: (r) => sellingMargin(r, r.costings).margin },
  {
    key: "marginPercent",
    label: "Margin % (per line)",
    kind: "measure",
    format: "percent",
    get: (r) => {
      const { revenue, margin } = sellingMargin(r, r.costings)
      return revenue > 0 ? margin / revenue : null
    },
  },
  {
    key: "unbilled",
    label: "Not billed (revenue)",
    kind: "measure",
    format: "idr",
    get: (r) => (r.customerInvoice ? 0 : sellingMargin(r, r.costings).revenue),
  },
]

export const SELLING_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Revenue by customer and month",
    config: { rows: ["customer"], columns: ["created"], dateGrain: { created: "month" }, values: [{ field: "revenue", agg: "sum" }] },
  },
  {
    name: "Not billed, by customer",
    config: {
      rows: ["customer", "salesJob"],
      values: [{ field: "unbilled", agg: "sum" }, { field: "lines", agg: "sum" }],
      filters: { billing: ["Not billed"] },
      filterFields: ["billing"],
      sort: { by: "value", dir: "desc" },
    },
  },
  {
    name: "Profit by sales job",
    config: {
      rows: ["salesJob"],
      values: [
        { field: "revenue", agg: "sum" },
        { field: "cost", agg: "sum" },
        { field: "profit", agg: "sum" },
      ],
      sort: { by: "value", dir: "desc" },
    },
  },
]
