import Link from "next/link"
import { IconArrowLeft } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** The one "Back to …" control, above a page's title, so every page goes back the same way. */
export function BackLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Button asChild variant="ghost" className={cn("-ml-3 mb-3 text-muted-foreground", className)}>
      <Link href={href}>
        <IconArrowLeft />
        {children}
      </Link>
    </Button>
  )
}
