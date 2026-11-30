"use client"

import dynamic from "next/dynamic"
import type { ComponentType } from "react"

import type { CreateTarget } from "@/components/entities/entity-create"
import type { QuickViewProps } from "@/components/entities/entity-views"
import type { EntityType } from "@/lib/entities"

/**
 * Quick views and quick-add targets owned by the parties area. Merged into the
 * global registries (entity-views.tsx / entity-create.tsx); entries here win.
 * Load panels with next/dynamic so they stay out of the first page load.
 */
export const VIEWS: Partial<Record<EntityType, ComponentType<QuickViewProps>>> = {
  customer: dynamic(() => import("@/components/directory/party-quick-views").then((m) => m.CustomerQuickView), { ssr: false }),
  vendor: dynamic(() => import("@/components/directory/party-quick-views").then((m) => m.VendorQuickView), { ssr: false }),
}

// Customer and vendor quick-add dialogs are already registered in entity-create.tsx.
export const CREATE: Partial<Record<EntityType, CreateTarget>> = {}
