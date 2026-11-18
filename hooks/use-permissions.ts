"use client"

import { useMyPermissions } from "@/hooks/use-my-permissions"
import {
  allowedShipmentTypesFromRole,
  canAccessRouteWithPermissions,
  canPickWithPermissions,
  canReadDataWithPermissions,
  canReadContainersWithPermissions,
  canReadResource,
  canReadShipmentsForVendorInvoiceWithPermissions,
  canReadVendorsForVendorInvoiceWithPermissions,
  canWriteResource,
  canWriteShipmentTypeWithPermissions,
  can as canAction,
  type AppModule,
  type AppResource,
  type PermissionAction,
  type ShipmentType,
  type UserRole,
} from "@/lib/permissions"

export function usePermissions() {
  const { session, roleSlug, permissions, isPending, error } = useMyPermissions()
  const role = roleSlug ?? "viewer"
  const perms = permissions?.permissions
  const roleDetails = permissions?.role ?? null

  return {
    session,
    isPending,
    error,
    role,
    rawRole: roleSlug,
    roleDetails,
    permissions: perms,
    can: (module: AppModule, action: PermissionAction) =>
      canAction(perms, module, action, role),
    /** May open the module's page and full records. */
    canView: (module: AppModule) => canAction(perms, module, "view", role),
    /** May read the module's records in other screens (page access or "Data only"). */
    canReadData: (module: AppModule) => canReadDataWithPermissions(perms, module, role),
    /** May choose the module's records in a form (page access or a picker grant). */
    canPick: (module: AppModule) => canPickWithPermissions(perms, module, role),
    canRead: (resource: AppResource) => canReadResource(perms, resource, role),
    canWrite: (resource: AppResource) => canWriteResource(perms, resource, role),
    /** Create or edit shipments of this type, or the given action only. */
    canWriteShipmentType: (
      shipmentType: ShipmentType | string | undefined,
      action?: "create" | "edit" | "delete"
    ) => canWriteShipmentTypeWithPermissions(perms, roleDetails, shipmentType, role, action),
    canAccessRoute: (pathname: string) =>
      canAccessRouteWithPermissions(perms, pathname, role),
    allowedShipmentTypes: allowedShipmentTypesFromRole(roleDetails, role),
    canReadVendorsForVendorInvoice: () =>
      canReadVendorsForVendorInvoiceWithPermissions(perms, role),
    canReadShipmentsForVendorInvoice: () =>
      canReadShipmentsForVendorInvoiceWithPermissions(perms, role),
    canReadContainers: () => canReadContainersWithPermissions(perms, role),
  }
}

export type { AppResource, AppModule, PermissionAction, ShipmentType, UserRole }
