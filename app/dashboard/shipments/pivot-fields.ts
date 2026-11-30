import type { Shipment } from "@/app/dashboard/shipments/columns"
import type { PivotPreset } from "@/components/pivot/pivot-views-menu"
import { parseLocalDate } from "@/lib/date-input"
import type { PivotField } from "@/lib/pivot"
import { salesBilling } from "@/lib/sales-billing"
import { formatShipmentStatus } from "@/lib/shipment-status"
import { vesselLabel } from "@/lib/shipment-reference"
import { vendorLabel } from "@/lib/vendor-label"

/** The list item, plus fields the list endpoint returns that the shared type leaves out. */
export type ShipmentPivotRow = Shipment & {
  createdAt?: string | null
  createdBy?: { name?: string | null } | null
}

/** TEU of one container from its size name: 20ft = 1, 40ft/45ft = 2; unknown sizes count nothing. */
export function containerTeu(sizeName: string | null | undefined): number | null {
  const size = sizeName?.match(/\d+/)?.[0]
  if (size === "20") return 1
  if (size === "40" || size === "45") return 2
  return null
}

const titleCase = (value: string | null | undefined) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : null

const ops = (row: ShipmentPivotRow) => row.shipmentOperational
const services = (row: ShipmentPivotRow) => ops(row)?.services ?? []
const route = (row: ShipmentPivotRow) => {
  const from = ops(row)?.portDeparture?.portName
  const to = ops(row)?.portDestination?.portName
  return from || to ? `${from || "(blank)"} → ${to || "(blank)"}` : null
}

const BASE_FIELDS: PivotField<ShipmentPivotRow>[] = [
  { key: "customer", label: "Customer", kind: "dimension", get: (r) => r.customerCode?.customerName },
  { key: "shipper", label: "Shipper", kind: "dimension", get: (r) => r.customerShipper?.name },
  { key: "type", label: "Shipment type", kind: "dimension", get: (r) => titleCase(ops(r)?.shipmentType) },
  { key: "status", label: "Status", kind: "dimension", get: (r) => formatShipmentStatus(r.status) },
  { key: "vessel", label: "Vessel", kind: "dimension", get: (r) => ops(r)?.vessel?.vesselName },
  { key: "voyage", label: "Voyage", kind: "dimension", get: (r) => vesselLabel(ops(r)?.vessel) },
  { key: "origin", label: "Origin port", kind: "dimension", get: (r) => ops(r)?.portDeparture?.portName },
  { key: "originCountry", label: "Origin country", kind: "dimension", get: (r) => ops(r)?.portDeparture?.portCountry },
  { key: "destination", label: "Destination port", kind: "dimension", get: (r) => ops(r)?.portDestination?.portName },
  { key: "destinationCountry", label: "Destination country", kind: "dimension", get: (r) => ops(r)?.portDestination?.portCountry },
  { key: "route", label: "Route", kind: "dimension", get: route },
  { key: "service", label: "Service", kind: "dimension", get: (r) => services(r).map((s) => s.service.serviceName) },
  {
    key: "serviceVendor",
    label: "Service › vendor",
    kind: "dimension",
    get: (r) => services(r).map((s) => `${s.service.serviceName} › ${vendorLabel(s.vendor) ?? "(no vendor)"}`),
  },
  {
    key: "vendor",
    label: "Vendor",
    kind: "dimension",
    zipWith: "service", // with Service in rows, each service lists only its own vendors
    get: (r) => services(r).map((s) => vendorLabel(s.vendor) ?? "(no vendor)"),
  },
  {
    key: "containerSize",
    label: "Container size",
    kind: "dimension",
    get: (r) => (ops(r)?.shipmentOperationalContainers ?? []).map((c) => c.containerSize?.name ?? "(no size)"),
  },
  {
    key: "containerType",
    label: "Container type",
    kind: "dimension",
    get: (r) => (ops(r)?.shipmentOperationalContainers ?? []).map((c) => c.containerType?.name ?? "(no type)"),
  },
  { key: "salesLinked", label: "Linked sales job", kind: "dimension", get: (r) => (r.sales ? "Yes" : "No") },
  { key: "billing", label: "Billing", kind: "dimension", get: (r) => (r.sales ? salesBilling(r.sales).label : "No sales job") },
  { key: "etd", label: "ETD", kind: "date", get: (r) => ops(r)?.vessel?.etd },
  { key: "loadingIn", label: "Loading in", kind: "date", get: (r) => parseLocalDate(ops(r)?.loadingInAt) },
  { key: "loadingOut", label: "Loading out", kind: "date", get: (r) => parseLocalDate(ops(r)?.loadingOutAt) },
  { key: "eta", label: "ETA", kind: "date", get: (r) => parseLocalDate(ops(r)?.eta) },
  { key: "created", label: "Created", kind: "date", get: (r) => r.createdAt },
  { key: "createdBy", label: "Created by", kind: "dimension", get: (r) => r.createdBy?.name },
  { key: "shipments", label: "Shipments", kind: "measure", get: () => 1 },
  { key: "containers", label: "Containers", kind: "measure", get: (r) => ops(r)?.shipmentOperationalContainers?.length ?? 0 },
  {
    key: "teu",
    label: "TEU",
    kind: "measure",
    get: (r) =>
      (ops(r)?.shipmentOperationalContainers ?? []).reduce((sum, c) => sum + (containerTeu(c.containerSize?.name) ?? 0), 0),
  },
]

/**
 * Pivot fields for shipments: the fixed ones plus a "<service> vendor" field
 * for each service found in the loaded rows.
 */
export function shipmentPivotFields(rows: ShipmentPivotRow[]): PivotField<ShipmentPivotRow>[] {
  const serviceNames = new Map<string, string>()
  for (const row of rows) for (const line of services(row)) serviceNames.set(line.serviceId, line.service.serviceName)
  const vendorFields = [...serviceNames]
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map(([serviceId, name]): PivotField<ShipmentPivotRow> => ({
      key: `vendor:${serviceId}`,
      label: `${name} vendor`,
      kind: "dimension",
      get: (r) => {
        const lines = services(r).filter((s) => s.serviceId === serviceId)
        return lines.length ? lines.map((s) => vendorLabel(s.vendor) ?? "(no vendor)") : null
      },
    }))
  const measuresAt = BASE_FIELDS.findIndex((f) => f.kind === "measure")
  return [...BASE_FIELDS.slice(0, measuresAt), ...vendorFields, ...BASE_FIELDS.slice(measuresAt)]
}

export const SHIPMENT_PIVOT_PRESETS: PivotPreset[] = [
  {
    name: "Shipments by customer and month",
    config: { rows: ["customer"], columns: ["created"], dateGrain: { created: "month" }, values: [{ field: "shipments", agg: "sum" }] },
  },
  {
    name: "TEU by route",
    config: {
      rows: ["route"],
      values: [{ field: "teu", agg: "sum" }, { field: "shipments", agg: "sum" }],
      sort: { by: "value", dir: "desc" },
    },
  },
  {
    // Each vendor's share of a service's shipments.
    name: "Vendor share by service",
    config: { rows: ["service", "vendor"], values: [{ field: "shipments", agg: "sum" }], showAs: "pctParent" },
  },
]
