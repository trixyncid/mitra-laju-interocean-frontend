"use client"

import Link from "next/link"
import type { ComponentProps, MouseEvent } from "react"

import { useOptionalEntityHub } from "@/components/entities/entity-hub"
import { usePermissions } from "@/hooks/use-permissions"
import type { EntityType } from "@/lib/entities"
import type { AppModule } from "@/lib/permissions"
import { cn } from "@/lib/utils"

type RecordLinkProps = ComponentProps<typeof Link> & {
  /** The module that owns the target page. */
  module: AppModule
  /**
   * Open the record in the quick view on a plain click (Ctrl/⌘/middle-click
   * still opens `href` as a normal link). `title` feeds "Recently viewed".
   */
  view?: { type: EntityType; id: string; title?: string }
}

/**
 * A link to another module's record. Roles that can see the record inside their
 * own work but not open its page get plain text instead of a dead click.
 */
export function RecordLink({ module, href, className, children, view, onClick, ...props }: RecordLinkProps) {
  const { canView } = usePermissions()
  const hub = useOptionalEntityHub()

  if (!canView(module)) {
    return (
      <span title={props.title} className={cn(className, "cursor-default hover:no-underline")}>
        {children}
      </span>
    )
  }

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (!view || !hub || event.defaultPrevented) return
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    hub.openView(view.type, view.id, view.title ?? (typeof children === "string" ? children : undefined))
  }

  return (
    <Link href={href} className={className} onClick={handleClick} {...props}>
      {children}
    </Link>
  )
}
