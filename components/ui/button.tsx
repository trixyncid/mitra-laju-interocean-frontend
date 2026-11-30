import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      // default: the one main action of a page, dialog or section.
      // outline: every other action, Cancel included. ghost: icon tools in a
      // header or row. destructive: only the final "Delete" in a confirm. link: inline text.
      variant: {
        default:
          "bg-primary bg-[image:var(--mli-gradient-brand)] text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.2),var(--mli-glow-primary)] hover:brightness-110 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_22px_-6px_rgba(var(--mli-brand-rgb),0.6)]",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "border border-transparent bg-card text-foreground shadow-[var(--mli-highlight),var(--mli-elev-1)] hover:bg-muted hover:shadow-[var(--mli-highlight),var(--mli-elev-2)]",
        ghost:
          "hover:bg-muted hover:text-foreground",
        link: "rounded-none text-primary underline-offset-4 hover:underline",
      },
      // One size for every button, matching inputs and the top bar (40px), so
      // controls line up and nothing looks more or less important by size.
      // Icon buttons are the same 40px square. `icon-xs` is only for a control
      // that sits inside another one (an input's clear ×, a row inside a list).
      size: {
        default: "h-10 px-5 py-2 has-[>svg]:px-4",
        icon: "size-10",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
