"use client"

import type { ReactNode } from "react"

import { RecordLink } from "@/components/record-link"
import { ENTITIES, type EntityType } from "@/lib/entities"
import { cn } from "@/lib/utils"

/**
 * A RecordLink built from the entity registry: click opens the quick view,
 * Ctrl/⌘-click the record's page (or its list when it has none). Plain text without an id.
 */
export function EntityLink({
  type,
  id,
  title,
  className,
  children,
}: {
  type: EntityType
  id: string | null | undefined
  /** Name for "Recently viewed" when the children aren't plain text. */
  title?: string
  className?: string
  children: ReactNode
}) {
  if (!id) return <>{children}</>
  const meta = ENTITIES[type]
  return (
    <RecordLink
      module={meta.module}
      href={meta.href?.(id) ?? meta.listHref}
      view={{ type, id, title }}
      className={cn("underline-offset-2 hover:underline", className)}
    >
      {children}
    </RecordLink>
  )
}
