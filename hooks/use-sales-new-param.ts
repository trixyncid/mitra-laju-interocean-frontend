import { useEffect } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { useEntityHub } from "@/components/entities/entity-hub"
import type { EntityType } from "@/lib/entities"

/**
 * `?new=1` on a commercial list (sales, costing, selling) opens the app-wide
 * quick-add form for `type`, then drops the param so Back and refresh don't reopen it.
 */
export function useNewParam(type: EntityType) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const hub = useEntityHub()
  const openNew = searchParams.get("new") === "1"
  const allowed = hub.creatable.includes(type)

  useEffect(() => {
    if (!openNew) return
    const params = new URLSearchParams(searchParams.toString())
    params.delete("new")
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
    if (allowed) hub.create(type)
  }, [openNew, allowed, type, hub, pathname, router, searchParams])
}
