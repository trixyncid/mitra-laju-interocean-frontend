"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { FormLabel } from "@/components/ui/form-label"
import { TextField } from "@/components/ui/text-field"
import { Checkbox } from "@/components/ui/checkbox"
import { ModuleAccessEditor } from "@/components/roles/module-access-editor"
import {
  useCreateRole,
  useRoleModules,
  useUpdateRole,
} from "@/hooks/use-roles"
import type { Role, RolePermission } from "@/services/roles.service"
import {
  isFinancialModule,
  isModuleEnabled,
} from "@/lib/feature-flags"
import type { AppModule, ShipmentType } from "@/lib/permissions"
import { toast } from "sonner"

const SHIPMENT_TYPES: ShipmentType[] = ["EXPORT", "IMPORT", "DOMESTIC"]

function mergePermissions(
  modules: AppModule[],
  existing: RolePermission[] | undefined
): RolePermission[] {
  const map = new Map(existing?.map((p) => [p.module, p]))
  return modules.map((module) => {
    const row = map.get(module)
    return {
      module,
      canView: row?.canView ?? false,
      canCreate: row?.canCreate ?? false,
      canEdit: row?.canEdit ?? false,
      canDelete: row?.canDelete ?? false,
      canExport: row?.canExport ?? false,
      canAccessData: row?.canAccessData ?? false,
    }
  })
}

export default function RoleForm({
  mode,
  role,
}: {
  mode: "create" | "edit"
  role?: Role
}) {
  const router = useRouter()
  const { data: catalog, isLoading: modulesLoading } = useRoleModules()
  const createRole = useCreateRole()
  const updateRole = useUpdateRole()

  const modules = useMemo(
    () =>
      (catalog ?? [])
        .map((m) => m.key)
        .filter((key) => !isFinancialModule(key) || isModuleEnabled(key)),
    [catalog]
  )

  const [name, setName] = useState(role?.name ?? "")
  const [slug, setSlug] = useState(role?.slug ?? "")
  const [description, setDescription] = useState(role?.description ?? "")
  const [allowedShipmentTypes, setAllowedShipmentTypes] = useState<ShipmentType[]>(
    role?.allowedShipmentTypes ?? []
  )
  const [permissions, setPermissions] = useState<RolePermission[]>(() =>
    mergePermissions(
      [
        "DASHBOARD",
        "CUSTOMER",
        "VENDOR",
        "PORT",
        "VESSEL",
        "CONTAINER",
        "SERVICE",
        "SHIPMENT",
        ...(isModuleEnabled("VENDOR_INVOICE") ? (["VENDOR_INVOICE"] as const) : []),
        ...(isModuleEnabled("COSTING") ? (["COSTING"] as const) : []),
        ...(isModuleEnabled("SELLING") ? (["SELLING"] as const) : []),
        ...(isModuleEnabled("SALES") ? (["SALES"] as const) : []),
        ...(isModuleEnabled("CUSTOMER_INVOICE") ? (["CUSTOMER_INVOICE"] as const) : []),
        "USER",
        "ROLE",
      ],
      role?.permissions
    )
  )

  // Sync permissions when catalog loads
  const resolvedPermissions = useMemo(() => {
    if (modules.length === 0) return permissions
    return mergePermissions(modules, permissions)
  }, [modules, permissions])

  const isSystem = role?.isSystem ?? false
  const isPending = createRole.isPending || updateRole.isPending

  function setFlags(module: AppModule, flags: Partial<Omit<RolePermission, "module" | "id">>) {
    setPermissions((prev) => {
      const base = mergePermissions(
        modules.length ? modules : prev.map((p) => p.module),
        prev
      )
      return base.map((row) => (row.module === module ? { ...row, ...flags } : row))
    })
  }

  function toggleShipmentType(type: ShipmentType) {
    setAllowedShipmentTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    )
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      toast.error("Please enter a name")
      return
    }
    if (!slug.trim()) {
      toast.error("Please enter a code")
      return
    }

    const payloadPermissions = resolvedPermissions.filter(
      (p) => p.canView || p.canCreate || p.canEdit || p.canDelete || p.canAccessData
    )

    if (mode === "create") {
      createRole.mutate(
        {
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim() || null,
          allowedShipmentTypes,
          permissions: payloadPermissions,
        },
        {
          onSuccess: (data) => router.push(`/dashboard/roles/${data.id}`),
        }
      )
      return
    }

    if (!role) return
    updateRole.mutate(
      {
        id: role.id,
        payload: isSystem
          ? {
              name: name.trim(),
              description: description.trim() || null,
            }
          : {
              name: name.trim(),
              slug: slug.trim(),
              description: description.trim() || null,
              allowedShipmentTypes,
              permissions: payloadPermissions,
            },
      },
      {
        onSuccess: () => router.push("/dashboard/roles"),
      }
    )
  }

  if (modulesLoading) {
    return <p className="text-sm text-muted-foreground">Loading modules…</p>
  }

  return (
    <form className="space-y-8" onSubmit={onSubmit}>
      <div className="max-w-lg space-y-4">
        <TextField
          label="Name"
          required
          id="role-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          label="Code"
          required
          id="role-slug"
          value={slug}
          disabled={isSystem}
          onChange={(e) =>
            setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_"))
          }
          description={
            isSystem
              ? "The code of a system role cannot be changed."
              : "A short name for the system, in small letters. Use _ instead of spaces, for example sales_staff."
          }
        />
        <div className="space-y-2">
          <FormLabel htmlFor="role-description">Description</FormLabel>
          <textarea
            id="role-description"
            className="min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>

      {isSystem ? (
        <p className="rounded-md border border-border/60 bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          System roles can do everything. Their access cannot be changed.
        </p>
      ) : (
        <>
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-semibold">Shipment types</h3>
              <p className="text-sm text-muted-foreground">
                Tick the shipment types this role can work on. Leave all empty to allow every
                type.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              {SHIPMENT_TYPES.map((type) => (
                <label key={type} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={allowedShipmentTypes.includes(type)}
                    onCheckedChange={() => toggleShipmentType(type)}
                  />
                  <span>{type}</span>
                </label>
              ))}
            </div>
          </div>

          <ModuleAccessEditor rows={resolvedPermissions} onChange={setFlags} />
        </>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isPending}>
          {mode === "edit"
            ? isPending
              ? "Saving..."
              : "Save changes"
            : isPending
              ? "Creating..."
              : "Create role"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/roles")}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
