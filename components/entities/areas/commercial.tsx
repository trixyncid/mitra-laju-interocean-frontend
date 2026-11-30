"use client"

import type { ComponentType } from "react"

import type { CreateTarget } from "@/components/entities/entity-create"
import type { QuickViewProps } from "@/components/entities/entity-views"
import type { EntityType } from "@/lib/entities"

/**
 * Quick views and quick-add targets owned by the commercial area. Merged into the
 * global registries (entity-views.tsx / entity-create.tsx); entries here win.
 * Sales, costing and selling are registered in the base registries.
 */
export const VIEWS: Partial<Record<EntityType, ComponentType<QuickViewProps>>> = {}

export const CREATE: Partial<Record<EntityType, CreateTarget>> = {}
