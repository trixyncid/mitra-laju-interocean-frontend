import type { VendorInvoice } from "@/app/dashboard/vendor-invoices/columns"
import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import { formatVendorInvoiceContainerMix } from "@/components/ui/container-summary-tags"
import { parseLocalDate } from "@/lib/date-input"
import type { PivotField } from "@/lib/pivot"
import { vendorInvoiceInvoiceTotals, vendorInvoiceLineGross, vendorInvoiceLinePph23Amount, vendorInvoiceLineVatAmount, vendorInvoiceInvoiceLineNet } from "@/lib/utils"
import type { VendorInvoiceBreakdownListItem } from "@/services/vendor-invoice.service"

const typeLabel = (type: string | null | undefined) => (type === "REIMBURSEMENT" ? "Reimbursement" : type ? "Invoice" : null)
const statusLabel = (status: string) => (status === "PAID" ? "Paid" : "Unpaid")
const modifiedBy = (by: VendorInvoice["updatedBy"]) => (typeof by === "string" ? by : by?.name)
const totals = (row: VendorInvoice) => vendorInvoiceInvoiceTotals(row.vendorInvoiceBreakdowns ?? [])

export const VENDOR_INVOICE_PIVOT_FIELDS: PivotField<VendorInvoice>[] = [
  { key: "vendor", label: "Vendor", kind: "dimension", get: (r) => r.vendor?.vendorName },
  { key: "type", label: "Type", kind: "dimension", get: (r) => typeLabel(r.vendorInvoiceType) },
  { key: "status", label: "Status", kind: "dimension", get: (r) => statusLabel(r.status) },
  { key: "vessel", label: "Vessel", kind: "dimension", get: (r) => r.vendorVessel?.trim() || null },
  { key: "containers", label: "Container", kind: "dimension", get: (r) => formatVendorInvoiceContainerMix(r.vendorInvoiceBreakdowns) || null },
  { key: "hasTaxInvoice", label: "Has tax invoice", kind: "dimension", get: (r) => (r.taxInvoice?.trim() ? "Yes" : "No") },
  { key: "invoiceDate", label: "Invoice date", kind: "date", get: (r) => parseLocalDate(r.vendorInvoiceDate) },
  { key: "paymentDate", label: "Payment date", kind: "date", get: (r) => parseLocalDate(r.paymentDate) },
  { key: "created", label: "Created", kind: "date", get: (r) => r.createdAt },
  { key: "modifiedBy", label: "Modified by", kind: "dimension", get: (r) => modifiedBy(r.updatedBy) },
  { key: "invoices", label: "Invoices", kind: "measure", get: () => 1 },
  {
    key: "charges",
    label: "Charges",
    kind: "measure",
    get: (r) => r._count?.vendorInvoiceBreakdowns ?? r.vendorInvoiceBreakdowns?.length ?? 0,
  },
  { key: "subtotal", label: "Subtotal", kind: "measure", format: "idr", get: (r) => totals(r).gross },
  { key: "vat", label: "VAT", kind: "measure", format: "idr", get: (r) => totals(r).vatAmount },
  { key: "pph23", label: "PPh 23", kind: "measure", format: "idr", get: (r) => totals(r).pph23Amount },
  { key: "payable", label: "Amount payable", kind: "measure", format: "idr", get: (r) => totals(r).net },
  { key: "unpaid", label: "Unpaid amount", kind: "measure", format: "idr", get: (r) => (r.status === "PAID" ? 0 : totals(r).net) },
]

export const VENDOR_INVOICE_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Payables by vendor and month",
    config: { rows: ["vendor"], columns: ["invoiceDate"], dateGrain: { invoiceDate: "month" }, values: [{ field: "payable", agg: "sum" }] },
  },
  {
    name: "Unpaid amount by vendor",
    config: {
      rows: ["vendor"],
      filters: { status: ["Unpaid"] },
      filterFields: ["status"],
      values: [{ field: "unpaid", agg: "sum" }, { field: "invoices", agg: "sum" }],
      sort: { by: "value", dir: "desc" },
    },
  },
  {
    // PPh 23 is reported by invoice month, same as the PPh 23 export.
    name: "PPh 23 by month",
    config: {
      rows: ["invoiceDate"],
      dateGrain: { invoiceDate: "month" },
      values: [{ field: "pph23", agg: "sum" }, { field: "subtotal", agg: "sum" }],
    },
  },
]

type Line = VendorInvoiceBreakdownListItem
const invoiceOf = (r: Line) => r.vendorInvoice

export const VENDOR_CHARGE_PIVOT_FIELDS: PivotField<Line>[] = [
  { key: "charge", label: "Charge", kind: "dimension", get: (r) => r.productDescription?.trim() || null },
  { key: "vendor", label: "Vendor", kind: "dimension", get: (r) => invoiceOf(r).vendor?.vendorName },
  { key: "invoice", label: "Invoice #", kind: "dimension", get: (r) => invoiceOf(r).vendorInvoiceNumber },
  { key: "matched", label: "Matched to costing", kind: "dimension", get: (r) => (r.costing ? "Matched" : "Unmatched") },
  { key: "costing", label: "Costing", kind: "dimension", get: (r) => (r.costing ? r.costing.costingDescription ?? r.productDescription : null) },
  { key: "status", label: "Payment", kind: "dimension", get: (r) => statusLabel(invoiceOf(r).status) },
  { key: "vessel", label: "Vessel", kind: "dimension", get: (r) => invoiceOf(r).vendorVessel?.trim() || null },
  { key: "containerSize", label: "Container size", kind: "dimension", get: (r) => r.containerSize?.name },
  { key: "containerType", label: "Container type", kind: "dimension", get: (r) => r.containerType?.name },
  { key: "invoiceDate", label: "Invoice date", kind: "date", get: (r) => parseLocalDate(invoiceOf(r).vendorInvoiceDate) },
  { key: "paymentDate", label: "Payment date", kind: "date", get: (r) => parseLocalDate(invoiceOf(r).paymentDate) },
  { key: "charges", label: "Charges", kind: "measure", get: () => 1 },
  { key: "quantity", label: "Quantity", kind: "measure", get: (r) => Number(r.quantity) || 0 },
  { key: "subtotal", label: "Charge total", kind: "measure", format: "idr", get: vendorInvoiceLineGross },
  { key: "vat", label: "VAT", kind: "measure", format: "idr", get: vendorInvoiceLineVatAmount },
  { key: "pph23", label: "PPh 23", kind: "measure", format: "idr", get: vendorInvoiceLinePph23Amount },
  { key: "payable", label: "Amount payable", kind: "measure", format: "idr", get: vendorInvoiceInvoiceLineNet },
]

export const VENDOR_CHARGE_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Charges by type and vendor",
    config: { rows: ["charge", "vendor"], values: [{ field: "subtotal", agg: "sum" }, { field: "charges", agg: "sum" }] },
  },
  {
    name: "Unmatched charges by vendor",
    config: {
      rows: ["vendor", "charge"],
      filters: { matched: ["Unmatched"] },
      filterFields: ["matched"],
      values: [{ field: "charges", agg: "sum" }, { field: "subtotal", agg: "sum" }],
      sort: { by: "value", dir: "desc" },
    },
  },
  {
    name: "Costing match rate by vendor",
    config: { rows: ["vendor"], columns: ["matched"], values: [{ field: "charges", agg: "sum" }], showAs: "pctRow" },
  },
]
