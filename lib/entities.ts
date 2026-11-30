import {
  IconBox,
  IconBriefcase,
  IconBuildingLighthouse,
  IconBuildingWarehouse,
  IconCalculator,
  IconFileDollar,
  IconFileInvoice,
  IconReceipt,
  IconShieldCog,
  IconShip,
  IconTruck,
  IconTruckDelivery,
  IconUserCog,
  IconUsersGroup,
  type Icon,
} from "@tabler/icons-react"

import type { AppModule } from "@/lib/permissions"

/**
 * Every kind of record the app knows about. Quick view, quick add, global
 * search and record links all key off this list, so a new record type only
 * needs an entry here (plus its search / view / create in components/entities).
 */
export type EntityType =
  | "shipment"
  | "sales"
  | "costing"
  | "selling"
  | "customerInvoice"
  | "vendorInvoice"
  | "customer"
  | "vendor"
  | "port"
  | "vessel"
  | "service"
  | "containerSize"
  | "containerType"
  | "user"
  | "role"

export type EntityMeta = {
  label: string
  plural: string
  icon: Icon
  module: AppModule
  listHref: string
  /** Full page for one record; omitted when the record has no page of its own. */
  href?: (id: string) => string
}

export const ENTITIES: Record<EntityType, EntityMeta> = {
  shipment: { label: "Shipment", plural: "Shipments", icon: IconTruck, module: "SHIPMENT", listHref: "/dashboard/shipments", href: (id) => `/dashboard/shipments/${id}` },
  sales: { label: "Sales job", plural: "Sales jobs", icon: IconBriefcase, module: "SALES", listHref: "/dashboard/sales", href: (id) => `/dashboard/sales/${id}` },
  costing: { label: "Cost", plural: "Costing", icon: IconCalculator, module: "COSTING", listHref: "/dashboard/costings", href: (id) => `/dashboard/costings/${id}` },
  selling: { label: "Selling", plural: "Selling", icon: IconReceipt, module: "SELLING", listHref: "/dashboard/sellings", href: (id) => `/dashboard/sellings/${id}` },
  customerInvoice: { label: "Customer invoice", plural: "Customer invoices", icon: IconFileInvoice, module: "CUSTOMER_INVOICE", listHref: "/dashboard/customer-invoices", href: (id) => `/dashboard/customer-invoices/${id}` },
  vendorInvoice: { label: "Vendor invoice", plural: "Vendor invoices", icon: IconFileDollar, module: "VENDOR_INVOICE", listHref: "/dashboard/vendor-invoices", href: (id) => `/dashboard/vendor-invoices/${id}` },
  customer: { label: "Customer", plural: "Customers", icon: IconUsersGroup, module: "CUSTOMER", listHref: "/dashboard/customers", href: (id) => `/dashboard/customers/${id}` },
  vendor: { label: "Vendor", plural: "Vendors", icon: IconBuildingWarehouse, module: "VENDOR", listHref: "/dashboard/vendors", href: (id) => `/dashboard/vendors/${id}` },
  port: { label: "Port", plural: "Ports", icon: IconBuildingLighthouse, module: "PORT", listHref: "/dashboard/ports" },
  vessel: { label: "Vessel", plural: "Vessels", icon: IconShip, module: "VESSEL", listHref: "/dashboard/vessels" },
  service: { label: "Service", plural: "Services", icon: IconTruckDelivery, module: "SERVICE", listHref: "/dashboard/services" },
  containerSize: { label: "Container size", plural: "Container sizes", icon: IconBox, module: "CONTAINER", listHref: "/dashboard/containers" },
  containerType: { label: "Container type", plural: "Container types", icon: IconBox, module: "CONTAINER", listHref: "/dashboard/containers" },
  user: { label: "User", plural: "Users", icon: IconUserCog, module: "USER", listHref: "/dashboard/users", href: (id) => `/dashboard/users/${id}` },
  role: { label: "Role", plural: "Roles", icon: IconShieldCog, module: "ROLE", listHref: "/dashboard/roles", href: (id) => `/dashboard/roles/${id}` },
}

export const ENTITY_TYPES = Object.keys(ENTITIES) as EntityType[]

export function isEntityType(value: string): value is EntityType {
  return value in ENTITIES
}

/** `?view=shipment:abc` — the quick view's URL form, so a peek is linkable and Back closes it. */
export const QUICK_VIEW_PARAM = "view"

export function encodeQuickView(type: EntityType, id: string) {
  return `${type}:${id}`
}

export function decodeQuickView(value: string | null): { type: EntityType; id: string } | null {
  if (!value) return null
  const index = value.indexOf(":")
  if (index < 1) return null
  const type = value.slice(0, index)
  const id = value.slice(index + 1)
  return isEntityType(type) && id ? { type, id } : null
}

/** The job on screen: a `?view=sales:<id>` quick view, else the `/dashboard/sales/<id>` page. */
export function currentJobIdFrom(pathname: string, view: string | null) {
  const quick = decodeQuickView(view)
  if (quick?.type === "sales") return quick.id
  const match = pathname.match(/^\/dashboard\/sales\/([^/]+)$/)
  return match ? decodeURIComponent(match[1]) : null
}
