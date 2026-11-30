import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import { invoiceTotals } from "@/components/customer-invoices/invoice-format"
import { parseLocalDate } from "@/lib/date-input"
import type { PivotField } from "@/lib/pivot"
import { SALES_TYPE_LABEL } from "@/lib/types/sales"
import { vesselLabel } from "@/lib/shipment-reference"
import { INVOICE_STATUS_LABEL, INVOICE_TYPE_LABEL, type CustomerInvoice } from "@/lib/types/customer-invoice"

const customerName = (r: CustomerInvoice) => r.sales.customer?.customerName ?? r.sales.shipment?.customerCode?.customerName
const totals = (r: CustomerInvoice) => invoiceTotals(r.sellings)

export const CUSTOMER_INVOICE_PIVOT_FIELDS: PivotField<CustomerInvoice>[] = [
  { key: "customer", label: "Customer", kind: "dimension", get: customerName },
  { key: "status", label: "Status", kind: "dimension", get: (r) => INVOICE_STATUS_LABEL[r.customerInvoiceStatus] },
  { key: "type", label: "Type", kind: "dimension", get: (r) => INVOICE_TYPE_LABEL[r.customerInvoiceType] },
  { key: "salesType", label: "Sales type", kind: "dimension", get: (r) => SALES_TYPE_LABEL[r.sales.salesType] },
  { key: "sales", label: "Sales job", kind: "dimension", get: (r) => r.sales.salesNumber },
  { key: "vessel", label: "Vessel", kind: "dimension", get: (r) => r.sales.shipment?.shipmentOperational?.vessel?.vesselName },
  { key: "voyage", label: "Voyage", kind: "dimension", get: (r) => vesselLabel(r.sales.shipment?.shipmentOperational?.vessel) },
  { key: "hasTaxInvoice", label: "Has tax invoice", kind: "dimension", get: (r) => (r.taxInvoice?.trim() ? "Yes" : "No") },
  { key: "invoiceDate", label: "Invoice date", kind: "date", get: (r) => parseLocalDate(r.customerInvoiceDate) },
  { key: "paymentDate", label: "Payment date", kind: "date", get: (r) => parseLocalDate(r.paymentDate) },
  { key: "taxInvoiceDate", label: "Tax invoice date", kind: "date", get: (r) => parseLocalDate(r.taxInvoiceDate) },
  { key: "created", label: "Created", kind: "date", get: (r) => r.createdAt },
  { key: "createdBy", label: "Created by", kind: "dimension", get: (r) => r.createdBy?.name },
  { key: "invoices", label: "Invoices", kind: "measure", get: () => 1 },
  { key: "charges", label: "Charges", kind: "measure", get: (r) => r.sellings.length },
  { key: "subtotal", label: "Subtotal", kind: "measure", format: "idr", get: (r) => totals(r).subtotal },
  { key: "vat", label: "VAT", kind: "measure", format: "idr", get: (r) => totals(r).vat },
  { key: "pph23", label: "PPh 23", kind: "measure", format: "idr", get: (r) => totals(r).pph23 },
  { key: "due", label: "Amount due", kind: "measure", format: "idr", get: (r) => totals(r).due },
  { key: "unpaid", label: "Unpaid amount", kind: "measure", format: "idr", get: (r) => (r.customerInvoiceStatus === "PAID" ? 0 : totals(r).due) },
]

export const CUSTOMER_INVOICE_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Billed by customer and month",
    config: { rows: ["customer"], columns: ["invoiceDate"], dateGrain: { invoiceDate: "month" }, values: [{ field: "due", agg: "sum" }] },
  },
  {
    name: "Unpaid by customer",
    config: {
      rows: ["customer"],
      filters: { status: ["Unpaid"] },
      filterFields: ["status"],
      values: [{ field: "unpaid", agg: "sum" }, { field: "invoices", agg: "sum" }],
      sort: { by: "value", dir: "desc" },
    },
  },
  {
    name: "By invoice type",
    config: {
      rows: ["type"],
      columns: ["status"],
      values: [{ field: "due", agg: "sum" }, { field: "invoices", agg: "sum" }],
    },
  },
]
