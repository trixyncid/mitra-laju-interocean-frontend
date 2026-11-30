"use client"

import type { ReactNode } from "react"

import { PermissionGate } from "@/components/permission-gate"
import type { AppModule, ShipmentType } from "@/lib/permissions"

type WriteAction = "create" | "edit" | "delete"

/**
 * Shows its children only when the role may do `action` on `module` — the
 * same check the backend makes — so nobody sees a button that ends in
 * "you cannot do this". Renders `fallback` (default: nothing) otherwise.
 */
export function ActionGate({
  module,
  action,
  children,
  fallback = null,
}: {
  module: AppModule
  action: WriteAction
  children: ReactNode
  fallback?: ReactNode
}) {
  return (
    <PermissionGate module={module} action={action} fallback={fallback}>
      {children}
    </PermissionGate>
  )
}

/** Master data is several modules; name the one this control changes. */
export function MasterDataWriteGate({
  module,
  action,
  children,
  fallback,
}: {
  module: "CUSTOMER" | "VENDOR" | "PORT" | "VESSEL" | "CONTAINER" | "SERVICE"
  action: WriteAction
  children: ReactNode
  fallback?: ReactNode
}) {
  return (
    <ActionGate module={module} action={action} fallback={fallback}>
      {children}
    </ActionGate>
  )
}

export function ShipmentWriteGate({
  children,
  shipmentType,
  action,
}: {
  children: ReactNode
  shipmentType?: ShipmentType | string
  action?: WriteAction
}) {
  return (
    <PermissionGate resource="shipments" action={action} write shipmentType={shipmentType} fallback={null}>
      {children}
    </PermissionGate>
  )
}

export function VendorInvoiceWriteGate({ children, action = "edit" }: { children: ReactNode; action?: WriteAction }) {
  return (
    <ActionGate module="VENDOR_INVOICE" action={action}>
      {children}
    </ActionGate>
  )
}

export function CostingWriteGate({ children, action = "edit" }: { children: ReactNode; action?: WriteAction }) {
  return (
    <ActionGate module="COSTING" action={action}>
      {children}
    </ActionGate>
  )
}

export function SellingWriteGate({ children, action = "edit" }: { children: ReactNode; action?: WriteAction }) {
  return (
    <ActionGate module="SELLING" action={action}>
      {children}
    </ActionGate>
  )
}
