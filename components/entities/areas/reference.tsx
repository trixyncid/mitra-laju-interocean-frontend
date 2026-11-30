"use client"

import dynamic from "next/dynamic"
import type { ComponentType } from "react"

import type { CreateDialogProps, CreateTarget } from "@/components/entities/entity-create"
import type { QuickViewProps } from "@/components/entities/entity-views"
import type { EntityType } from "@/lib/entities"

/**
 * Quick views and quick-add targets owned by the reference area. Merged into the
 * global registries (entity-views.tsx / entity-create.tsx); entries here win.
 * Load panels with next/dynamic so they stay out of the first page load.
 */
const view = (pick: (m: typeof import("@/components/reference/reference-quick-views")) => ComponentType<QuickViewProps>) =>
  dynamic(async () => ({ default: pick(await import("@/components/reference/reference-quick-views")) }), { ssr: false })

const dialog = (loader: () => Promise<ComponentType<CreateDialogProps>>) =>
  dynamic(async () => ({ default: await loader() }), { ssr: false })

const close = (onClose: () => void) => (open: boolean) => {
  if (!open) onClose()
}

export const VIEWS: Partial<Record<EntityType, ComponentType<QuickViewProps>>> = {
  port: view((m) => m.PortQuickView),
  vessel: view((m) => m.VesselQuickView),
  service: view((m) => m.ServiceQuickView),
  containerSize: view((m) => m.ContainerSizeQuickView),
  containerType: view((m) => m.ContainerTypeQuickView),
  user: view((m) => m.UserQuickView),
  role: view((m) => m.RoleQuickView),
}

const containerDialog = (kind: "size" | "type") =>
  dialog(async () => {
    const { default: ContainerLookupForm } = await import("@/components/forms/container-lookup-form")
    return function CreateContainerLookup({ onClose, onCreated }: CreateDialogProps) {
      return (
        <ContainerLookupForm
          kind={kind}
          mode="create"
          name={undefined}
          isActive
          id={undefined}
          open
          onOpenChange={close(onClose)}
          onCreated={(c) => onCreated(c.id)}
        />
      )
    }
  })

export const CREATE: Partial<Record<EntityType, CreateTarget>> = {
  service: {
    Dialog: dialog(async () => {
      const { default: ServiceForm } = await import("@/components/forms/service-form")
      return function CreateService({ onClose, onCreated }: CreateDialogProps) {
        return (
          <ServiceForm
            mode="create"
            serviceCode={undefined}
            serviceName={undefined}
            isActive
            id={undefined}
            open
            onOpenChange={close(onClose)}
            onCreated={(s) => onCreated(s.id)}
          />
        )
      }
    }),
  },
  containerSize: { Dialog: containerDialog("size") },
  containerType: { Dialog: containerDialog("type") },
}
